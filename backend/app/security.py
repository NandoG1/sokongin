"""Password hashing and server-side sessions.

- Passwords: Argon2id through pwdlib (OWASP Password Storage Cheat Sheet's first choice).
- Sessions: a random token in an HttpOnly cookie; only its SHA-256 is stored, so a leaked
  database cannot be replayed as cookies, and logout deletes the row (real revocation).
"""

import hashlib
import secrets
from datetime import UTC, datetime, timedelta

from fastapi import Request, Response
from pwdlib import PasswordHash
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.models import User, UserSession

_hasher = PasswordHash.recommended()


def hash_password(password: str) -> str:
    return _hasher.hash(password)


def verify_password(password: str, password_hash: str | None) -> bool:
    if not password_hash:
        # Still spend the hashing time so response timing does not reveal whether the
        # account exists or has a password.
        _hasher.hash(password)
        return False
    return _hasher.verify(password, password_hash)


def _token_hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def start_session(db: Session, response: Response, request: Request, user: User, remember: bool) -> None:
    settings = get_settings()
    # token random dikirim ke browser, yang disimpen di DB cuma hash-nya
    token = secrets.token_urlsafe(32)
    lifetime = timedelta(days=settings.session_days_remember) if remember else timedelta(hours=settings.session_hours_default)
    now = datetime.now(UTC)
    db.add(
        UserSession(
            user_id=user.id,
            token_hash=_token_hash(token),
            expires_at=now + lifetime,
            user_agent=(request.headers.get("user-agent") or "")[:300],
        )
    )
    user.last_login_at = now
    # Housekeeping: drop this user's expired sessions.
    db.execute(delete(UserSession).where(UserSession.user_id == user.id, UserSession.expires_at < now))
    db.commit()
    response.set_cookie(
        settings.session_cookie_name,
        token,
        # Without "remember me" the cookie is a browser-session cookie (no max_age).
        max_age=int(lifetime.total_seconds()) if remember else None,
        httponly=True,
        secure=settings.cookie_secure,
        samesite="lax",
        path="/",
    )


def user_from_request(db: Session, request: Request) -> User | None:
    token = request.cookies.get(get_settings().session_cookie_name)
    if not token:
        return None
    row = db.execute(
        select(UserSession).where(UserSession.token_hash == _token_hash(token))
    ).scalar_one_or_none()
    # session yang udah lewat expires_at dianggap gak ada (barisnya baru dihapus pas login berikutnya)
    if row is None or row.expires_at < datetime.now(UTC):
        return None
    return row.user


# logout: hapus baris session di DB + hapus cookie-nya, jadi token lama gak bisa dipakai lagi
def end_session(db: Session, request: Request, response: Response) -> None:
    settings = get_settings()
    token = request.cookies.get(settings.session_cookie_name)
    if token:
        db.execute(delete(UserSession).where(UserSession.token_hash == _token_hash(token)))
        db.commit()
    response.delete_cookie(settings.session_cookie_name, path="/", httponly=True,
                           secure=settings.cookie_secure, samesite="lax")
