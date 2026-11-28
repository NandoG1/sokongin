"""Thin wrapper around the Gemini API (google-genai SDK) for JSON-only calls.

Structured output: the response must follow a JSON schema; enums restrict values such as
skill ids to the shared taxonomy (CONTEXT_SOKONGIN.md §4.1 / §4.5).

Resilience (Gemini models are sometimes overloaded: 503 "high demand", 504 "deadline expired"):
- retry with exponential backoff + jitter on 429/500/502/503/504, timeouts and network errors
  (https://ai.google.dev/gemini-api/docs/troubleshooting suggests waiting and retrying, or
  switching to another model, for 503);
- then switch to GEMINI_FALLBACK_MODEL;
- a model that just exhausted its retries is skipped for OVERLOAD_COOLDOWN seconds, so the
  next items of the same analysis go straight to the model that works.
"""

import hashlib
import json
import logging
import math
import random
import re
import threading
import time
from functools import lru_cache
from typing import Any

from app.config import get_settings

log = logging.getLogger(__name__)

RETRYABLE = {429, 500, 502, 503, 504}
OVERLOAD_COOLDOWN = 120.0
_overloaded_until: dict[str, float] = {}
_lock = threading.Lock()


class AiError(Exception):
    """Failure with a message that can be shown to the volunteer."""


# client Gemini dibikin sekali aja terus dipakai ulang (lru_cache)
@lru_cache
def _client():
    from google import genai
    from google.genai import types

    settings = get_settings()
    return genai.Client(
        api_key=settings.gemini_api_key,
        http_options=types.HttpOptions(timeout=settings.gemini_timeout_seconds * 1000),
    )


def _model_order(primary: str, fallback: str | None) -> list[str]:
    models = [primary] + ([fallback] if fallback and fallback != primary else [])
    now = time.monotonic()
    with _lock:
        healthy = [m for m in models if _overloaded_until.get(m, 0) <= now]
    # Healthy models first; if every model was overloaded recently, try them all anyway.
    return healthy + [m for m in models if m not in healthy]


def _mark_overloaded(model: str) -> None:
    with _lock:
        _overloaded_until[model] = time.monotonic() + OVERLOAD_COOLDOWN


# jeda makin lama tiap gagal, plus random dikit biar request gak barengan nyerbu lagi
def _sleep_backoff(attempt: int) -> None:
    time.sleep(2 * 2**attempt + random.uniform(0, 1))  # ~2s, ~4s, ~8s


MAX_QUOTA_WAIT = 60.0
_RETRY_IN = re.compile(r"retry in ([\d.]+)\s*s", re.IGNORECASE)


def _retry_delay(exc: Exception) -> float | None:
    """Seconds Google asks us to wait after a 429 ("Please retry in 54.1s"), if stated."""
    m = _RETRY_IN.search(str(getattr(exc, "message", "")) + " " + str(exc))
    return float(m.group(1)) if m else None


def generate_json(system: str, contents: list[Any], schema: dict) -> dict:
    return generate_json_ex(system, contents, schema)[0]


def generate_json_ex(
    system: str,
    contents: list[Any],
    schema: dict,
    *,
    model: str | None = None,
    fallback: str | None = None,
) -> tuple[dict, str]:
    """One JSON call that must match `schema`. Returns (data, model actually used)."""
    from google.genai import errors, types

    settings = get_settings()
    if not settings.gemini_api_key:
        raise AiError("Analisis AI belum aktif: GEMINI_API_KEY belum diisi di server.")

    primary = model or settings.gemini_model
    backup = fallback if fallback is not None else (settings.gemini_fallback_model or None)
    config = types.GenerateContentConfig(
        system_instruction=system,
        response_mime_type="application/json",
        response_json_schema=schema,
    )

    # last_code disimpen buat nentuin pesan error yang paling pas kalau semua percobaan gagal
    last_code: int | None = None
    for m in _model_order(primary, backup):
        for attempt in range(settings.gemini_attempts_per_model):
            try:
                resp = _client().models.generate_content(model=m, contents=contents, config=config)
                data = json.loads(resp.text or "")
                if m != primary:
                    log.info("Gemini fallback model %s answered (main model %s unavailable)", m, primary)
                return data, m
            except errors.APIError as exc:
                code = getattr(exc, "code", None)
                last_code = code
                log.warning("Gemini %s error %s (attempt %s): %s", m, code, attempt + 1, getattr(exc, "message", exc))
                if code in (401, 403):
                    raise AiError("API key Gemini ditolak. Periksa GEMINI_API_KEY di server.") from exc
                if code == 404:
                    break  # model not available for this key: try the fallback
                if code in RETRYABLE:
                    if attempt < settings.gemini_attempts_per_model - 1:
                        wait = _retry_delay(exc) if code == 429 else None
                        if wait is not None and wait <= MAX_QUOTA_WAIT:
                            # Free-tier per-minute quota: Google says how long to wait.
                            time.sleep(wait + 1)
                        elif wait is not None:
                            break  # long wait (e.g. daily quota): go to the fallback model now
                        else:
                            _sleep_backoff(attempt)
                        continue
                    _mark_overloaded(m)
                    break
                raise AiError("Permintaan ke Gemini ditolak. Detailnya tercatat di log server.") from exc
            except json.JSONDecodeError:
                # -1 cuma penanda internal: modelnya jawab tapi bukan JSON yang valid
                last_code = -1
                log.warning("Gemini %s returned non-JSON output (attempt %s)", m, attempt + 1)
                if attempt < settings.gemini_attempts_per_model - 1:
                    continue
                break
            except Exception as exc:  # timeouts, network errors
                last_code = 504
                log.warning("Gemini %s call failed (attempt %s): %r", m, attempt + 1, exc)
                if attempt < settings.gemini_attempts_per_model - 1:
                    _sleep_backoff(attempt)
                    continue
                _mark_overloaded(m)
                break

    if last_code == 404:
        raise AiError(f"Model Gemini \"{primary}\" tidak ditemukan. Periksa GEMINI_MODEL di server.")
    if last_code == 429:
        raise AiError("Kuota Gemini sedang habis atau terlalu banyak permintaan. Coba lagi beberapa menit lagi.")
    if last_code == -1:
        raise AiError("Jawaban AI tidak bisa dibaca. Coba analisis ulang.")
    raise AiError("Server Gemini sedang penuh. Kami sudah mencoba beberapa kali dan memakai model cadangan. Coba lagi beberapa menit lagi.")


# ------------------------------------------------------------------ embeddings (CONTEXT §7.2)

EMBED_DIMS = 768
_EMBED_BATCH = 50
_WORD = re.compile(r"[a-z0-9]+")


def _unit(values: list[float]) -> list[float]:
    # Truncated (768-dim) Gemini embeddings are not normalised by the API; normalise here so
    # cosine similarity is a dot product.
    n = math.sqrt(sum(x * x for x in values)) or 1.0
    return [x / n for x in values]


def _fake_vector(text: str) -> list[float]:
    """GEMINI_FAKE stand-in: hashed bag of words, so texts sharing words are similar."""
    v = [0.0] * EMBED_DIMS
    for w in _WORD.findall(text.lower()):
        v[int(hashlib.md5(w.encode()).hexdigest()[:8], 16) % EMBED_DIMS] += 1.0
    if not any(v):
        v[0] = 1.0
    return _unit(v)


def embed_texts(texts: list[str], task_type: str, attempts: int | None = None) -> list[list[float]]:
    """Unit-length embeddings, one per text. task_type: RETRIEVAL_QUERY for UMKM role tasks,
    RETRIEVAL_DOCUMENT for volunteer item tasks (https://ai.google.dev/gemini-api/docs/embeddings).
    `attempts` lowers the retry count on request paths that must stay fast."""
    if not texts:
        return []
    settings = get_settings()
    tries = attempts or settings.gemini_attempts_per_model
    if settings.gemini_fake:
        return [_fake_vector(t) for t in texts]
    if not settings.gemini_api_key:
        raise AiError("Analisis AI belum aktif: GEMINI_API_KEY belum diisi di server.")
    from google.genai import errors, types

    config = types.EmbedContentConfig(task_type=task_type, output_dimensionality=EMBED_DIMS)
    out: list[list[float]] = []
    for start in range(0, len(texts), _EMBED_BATCH):
        chunk = texts[start : start + _EMBED_BATCH]
        for attempt in range(tries):
            last = attempt == tries - 1
            try:
                resp = _client().models.embed_content(model=settings.gemini_embedding_model, contents=chunk, config=config)
                vectors = [_unit(list(e.values or [])) for e in (resp.embeddings or [])]
                if len(vectors) != len(chunk):
                    raise AiError("Jumlah embedding dari Gemini tidak sesuai.")
                out.extend(vectors)
                break
            except errors.APIError as exc:
                code = getattr(exc, "code", None)
                log.warning("Gemini embedding error %s (attempt %s): %s", code, attempt + 1, getattr(exc, "message", exc))
                if code in RETRYABLE and not last:
                    wait = _retry_delay(exc) if code == 429 else None
                    if wait is not None and wait <= MAX_QUOTA_WAIT:
                        time.sleep(wait + 1)
                    else:
                        _sleep_backoff(attempt)
                    continue
                raise AiError("Gagal membuat embedding di Gemini. Coba lagi beberapa menit lagi.") from exc
            except AiError:
                raise
            except Exception as exc:  # timeouts, network errors
                log.warning("Gemini embedding call failed (attempt %s): %r", attempt + 1, exc)
                if not last:
                    _sleep_backoff(attempt)
                    continue
                raise AiError("Gagal membuat embedding di Gemini. Coba lagi beberapa menit lagi.") from exc
    return out
