"""6-digit email verification codes.

- Code from `secrets` (CSPRNG); only an HMAC-SHA256 keyed with SECRET_KEY is stored.
- Expires after EMAIL_CODE_MINUTES; at most EMAIL_CODE_MAX_ATTEMPTS wrong tries per code.
- Resend cool-down and an hourly send cap limit abuse of the mail sender.
"""

import hashlib
import hmac
import secrets
from datetime import UTC, datetime, timedelta

from fastapi import BackgroundTasks
from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.config import get_settings
from app.deps import ApiError
from app.mailer import send_email, verification_email
from app.models import EmailVerification, User


def _hash(code: str) -> str:
    return hmac.new(get_settings().secret_key.encode(), code.encode(), hashlib.sha256).hexdigest()


def latest(db: Session, user: User) -> EmailVerification | None:
    return db.execute(
        select(EmailVerification)
        .where(EmailVerification.user_id == user.id)
        .order_by(EmailVerification.created_at.desc(), EmailVerification.id.desc())
        .limit(1)
    ).scalar_one_or_none()


def resend_wait(db: Session, user: User) -> int:
    """Seconds until another code may be sent (0 = now)."""
    last = latest(db, user)
    if last is None:
        return 0
    elapsed = (datetime.now(UTC) - last.created_at).total_seconds()
    # + 0.999 itu buat pembulatan ke atas, jadi gak muncul "tunggu 0 detik" padahal belum boleh
    return max(0, int(get_settings().email_resend_seconds - elapsed + 0.999))


def send_code(db: Session, user: User, tasks: BackgroundTasks, *, enforce_cooldown: bool = True) -> None:
    settings = get_settings()
    now = datetime.now(UTC)
    if enforce_cooldown:
        wait = resend_wait(db, user)
        if wait > 0:
            raise ApiError(429, f"Tunggu {wait} detik sebelum mengirim ulang kode.")
    sent_last_hour = db.scalar(
        select(func.count()).where(EmailVerification.user_id == user.id, EmailVerification.created_at > now - timedelta(hours=1))
    ) or 0
    if sent_last_hour >= settings.email_max_sends_per_hour:
        raise ApiError(429, "Terlalu banyak permintaan kode. Coba lagi dalam satu jam.")

    # Only the newest code is valid.
    db.execute(
        update(EmailVerification)
        .where(EmailVerification.user_id == user.id, EmailVerification.consumed_at.is_(None))
        .values(consumed_at=now)
    )
    # :06d biar angka kecil tetap 6 digit, misal 42 jadi 000042
    code = f"{secrets.randbelow(1_000_000):06d}"
    db.add(
        EmailVerification(
            user_id=user.id,
            email=user.email,
            code_hash=_hash(code),
            expires_at=now + timedelta(minutes=settings.email_code_minutes),
            created_at=now,
        )
    )
    db.commit()
    subject, text, html = verification_email(user.full_name, code, settings.email_code_minutes)
    tasks.add_task(send_email, user.email, subject, text, html)


def check_code(db: Session, user: User, code: str) -> None:
    settings = get_settings()
    # buang spasi / strip dari input user, yang dicek cuma angkanya
    code = "".join(ch for ch in code if ch.isdigit())
    row = latest(db, user)
    now = datetime.now(UTC)
    if row is None or row.consumed_at is not None or row.email != user.email:
        raise ApiError(400, "Kode tidak berlaku lagi. Tekan \"Kirim ulang kode\".", "code")
    if row.expires_at < now:
        raise ApiError(400, "Kode sudah kedaluwarsa. Tekan \"Kirim ulang kode\".", "code")
    if row.attempts >= settings.email_code_max_attempts:
        raise ApiError(429, "Terlalu banyak percobaan salah. Tekan \"Kirim ulang kode\".", "code")
    # compare_digest dipakai biar waktu pembandingannya sama terus (aman dari timing attack)
    if len(code) != 6 or not hmac.compare_digest(row.code_hash, _hash(code)):
        row.attempts += 1
        db.commit()
        left = settings.email_code_max_attempts - row.attempts
        if left <= 0:
            raise ApiError(429, "Kode salah dan batas percobaan habis. Tekan \"Kirim ulang kode\".", "code")
        raise ApiError(400, f"Kode salah. Sisa {left} kali percobaan.", "code")
    row.consumed_at = now
    user.email_verified_at = now
    db.commit()
