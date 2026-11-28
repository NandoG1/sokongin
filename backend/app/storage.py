"""KTP photo storage.

Follows the OWASP File Upload Cheat Sheet: size limit, type detected from the file
content (not the extension or the client's Content-Type), a random server-side file
name, storage outside any public folder, and the image is re-encoded so embedded
metadata (e.g. EXIF GPS location) is dropped.
"""

import io
import uuid
from dataclasses import dataclass
from pathlib import Path

from fastapi import UploadFile
from PIL import Image, ImageOps, UnidentifiedImageError

from app.config import get_settings
from app.deps import ApiError

# Plenty for a phone photo of an ID card; also bounds decompression-bomb images.
Image.MAX_IMAGE_PIXELS = 40_000_000

_FORMATS = {"JPEG": ("image/jpeg", ".jpg"), "PNG": ("image/png", ".png")}


@dataclass
class StoredImage:
    rel_path: str
    mime: str
    size: int
    width: int
    height: int
    original_name: str | None


def save_ktp(upload: UploadFile) -> StoredImage:
    settings = get_settings()
    # baca max + 1 byte, jadi kalau lebih dari batas langsung ketahuan tanpa baca semua file
    data = upload.file.read(settings.ktp_max_bytes + 1)
    if len(data) > settings.ktp_max_bytes:
        raise ApiError(413, "Foto KTP terlalu besar. Maksimal 5 MB.", "ktp")
    if not data:
        raise ApiError(422, "Unggah foto KTP untuk verifikasi.", "ktp")

    try:
        with Image.open(io.BytesIO(data)) as probe:
            fmt = probe.format
            probe.verify()
        if fmt not in _FORMATS:
            raise ApiError(422, "Format foto harus JPG atau PNG.", "ktp")
        # dibuka ulang karena setelah verify() objek gambarnya udah gak bisa dipakai
        with Image.open(io.BytesIO(data)) as img:
            img = ImageOps.exif_transpose(img)
            if fmt == "JPEG" and img.mode not in ("RGB", "L"):
                img = img.convert("RGB")
            out = io.BytesIO()
            if fmt == "JPEG":
                img.save(out, "JPEG", quality=90, optimize=True)
            else:
                img.save(out, "PNG", optimize=True)
            width, height = img.size
    except ApiError:
        raise
    except (UnidentifiedImageError, Image.DecompressionBombError, OSError, SyntaxError):
        raise ApiError(422, "File tidak terbaca sebagai foto. Unggah foto KTP berformat JPG atau PNG.", "ktp")

    mime, ext = _FORMATS[fmt]
    settings.ktp_dir.mkdir(parents=True, exist_ok=True)
    name = f"{uuid.uuid4().hex}{ext}"
    payload = out.getvalue()
    (settings.ktp_dir / name).write_bytes(payload)
    return StoredImage(
        rel_path=f"ktp/{name}",
        mime=mime,
        size=len(payload),
        width=width,
        height=height,
        original_name=(upload.filename or "")[:255] or None,
    )


def resolve(rel_path: str) -> Path:
    base = get_settings().storage_dir.resolve()
    # cek path-nya masih di dalam folder storage, biar gak bisa ../../ keluar folder
    path = (base / rel_path).resolve()
    if base not in path.parents:
        raise ApiError(404, "File tidak ditemukan.")
    return path
