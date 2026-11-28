"""Runtime settings, read from environment variables or backend/.env."""

from functools import lru_cache
from pathlib import Path

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=BACKEND_DIR / ".env", env_file_encoding="utf-8", extra="ignore")

    # postgresql+psycopg://USER:PASSWORD@HOST:PORT/DBNAME
    database_url: str = "postgresql+psycopg://postgres:postgres@127.0.0.1:5432/sokongin"

    # Public origin the browser uses (the Next.js app). API calls reach FastAPI through
    # Next.js rewrites, so cookies and OAuth redirects are all on this origin.
    public_url: str = "http://localhost:3000"

    # Signs the short-lived OAuth state cookie. Must be a long random string in production.
    secret_key: str = "dev-only-change-me"

    session_cookie_name: str = "sokongin_session"
    # Set true when served over HTTPS so cookies get the Secure flag.
    cookie_secure: bool = False
    session_days_remember: int = 30
    session_hours_default: int = 24

    google_client_id: str = ""
    google_client_secret: str = ""

    storage_dir: Path = BACKEND_DIR / "storage"
    # batas ukuran foto KTP 5 MB, harus sama kayak pesan error di storage.py
    ktp_max_bytes: int = 5 * 1024 * 1024

    # Outgoing email (verification codes). Neither BREVO_API_KEY nor SMTP_HOST = development
    # mode: the code is printed in the backend terminal instead of being sent.
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_from: str = ""
    # Brevo HTTPS API, used instead of SMTP when set (Railway blocks SMTP below the Pro plan).
    # BREVO_SENDER must be a sender address verified in Brevo.
    brevo_api_key: str = ""
    brevo_sender: str = ""
    email_code_minutes: int = 10
    email_code_max_attempts: int = 5
    email_resend_seconds: int = 60
    email_max_sends_per_hour: int = 5

    # Gemini (volunteer profile analysis, CV import). Model names change often; check
    # `uv run python -m app.cli gemini-check` after changing either value.
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash-lite"
    # Used when the main model keeps answering 503/504 (overloaded) or is not found.
    gemini_fallback_model: str = ""
    gemini_timeout_seconds: int = 40
    gemini_attempts_per_model: int = 3
    # Embeddings for responsibility fit (V4 / role tasks). 768 dims, normalised in code.
    gemini_embedding_model: str = "gemini-embedding-001"

    # Matching and accounts.
    invitation_days: int = 5
    password_reset_minutes: int = 30
    # Test-only: deterministic keyword-based stand-in for Gemini. Never enable in production.
    gemini_fake: bool = False

    @field_validator("database_url")
    @classmethod
    def _psycopg_driver(cls, v: str) -> str:
        # Supabase and most hosts hand out postgres:// or postgresql:// URLs. SQLAlchemy reads
        # those as the psycopg2 driver, which is not installed; this app uses psycopg 3.
        for prefix in ("postgres://", "postgresql://"):
            if v.startswith(prefix):
                return "postgresql+psycopg://" + v.removeprefix(prefix)
        return v

    @property
    def google_enabled(self) -> bool:
        return bool(self.google_client_id and self.google_client_secret)

    @property
    def email_enabled(self) -> bool:
        return bool(self.brevo_api_key or self.smtp_host)

    @property
    def ai_enabled(self) -> bool:
        return self.gemini_fake or bool(self.gemini_api_key)

    @property
    def ktp_dir(self) -> Path:
        return self.storage_dir / "ktp"


# pakai lru_cache jadi .env cuma dibaca sekali, sisanya ambil dari cache
@lru_cache
def get_settings() -> Settings:
    return Settings()
