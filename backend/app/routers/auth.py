"""Accounts: email/password and Google sign-in.

Google uses the OAuth 2.0 authorization-code flow on the server (Authlib):
https://developers.google.com/identity/protocols/oauth2/web-server
The browser only ever talks to the Next.js origin; /api/* is rewritten to this API,
so the redirect URI is <PUBLIC_URL>/api/auth/google/callback.
"""

import hashlib
import logging
import secrets
from datetime import UTC, datetime, timedelta
from typing import Literal

from authlib.integrations.starlette_client import OAuth, OAuthError
from fastapi import APIRouter, BackgroundTasks, Request, Response
from fastapi.responses import RedirectResponse
from pydantic import BaseModel, EmailStr, field_validator
from sqlalchemy import delete, select, update
from starlette.concurrency import run_in_threadpool

from app import email_codes, notify
from app.config import get_settings
from app.db import SessionLocal
from app.deps import DB, ApiError, CurrentUser
from app.models import PasswordReset, Role, User, UserSession
from app.schemas import ForgotIn, LoginIn, MeOut, RegisterIn, ResetIn
from app.security import end_session, hash_password, start_session, verify_password
from app.state import build_me

log = logging.getLogger(__name__)
router = APIRouter(prefix="/api/auth", tags=["auth"])

settings = get_settings()
oauth = OAuth()
# provider google cuma didaftarin kalau client id & secret-nya diisi di .env
if settings.google_enabled:
    oauth.register(
        name="google",
        server_metadata_url="https://accounts.google.com/.well-known/openid-configuration",
        client_id=settings.google_client_id,
        client_secret=settings.google_client_secret,
        client_kwargs={"scope": "openid email profile"},
    )


@router.post("/register", response_model=MeOut, status_code=201)
def register(body: RegisterIn, request: Request, response: Response, db: DB, tasks: BackgroundTasks) -> MeOut:
    existing = db.execute(select(User).where(User.email == body.email)).scalar_one_or_none()
    if existing is not None:
        if existing.password_hash is None and existing.google_sub:
            raise ApiError(409, "Email ini sudah terdaftar lewat Google. Masuk dengan tombol Google.", "email")
        raise ApiError(409, "Email ini sudah terdaftar. Silakan masuk.", "email")

    user = User(
        email=body.email,
        full_name=body.full_name,
        password_hash=hash_password(body.password),
        role=Role(body.role),
        terms_accepted_at=datetime.now(UTC),
    )
    db.add(user)
    # flush dulu biar user.id keisi, soalnya start_session butuh id-nya
    db.flush()
    start_session(db, response, request, user, remember=True)
    # Email/password sign-ups prove the address with a 6-digit code (Google sign-ups skip this).
    email_codes.send_code(db, user, tasks, enforce_cooldown=False)
    db.refresh(user)
    return build_me(db, user)


@router.post("/login", response_model=MeOut)
def login(body: LoginIn, request: Request, response: Response, db: DB) -> MeOut:
    user = db.execute(select(User).where(User.email == body.email)).scalar_one_or_none()
    if user is not None and user.password_hash is None:
        verify_password(body.password, None)  # equalise timing
        raise ApiError(401, "Akun ini dibuat dengan Google. Silakan masuk dengan tombol Google.")
    # pesan error disamain buat email gak ada & password salah, biar gak bisa nebak email terdaftar
    if user is None or not verify_password(body.password, user.password_hash):
        raise ApiError(401, "Email atau kata sandi salah.")
    start_session(db, response, request, user, remember=body.remember)
    return build_me(db, user)


@router.post("/logout", status_code=204)
def logout(request: Request, db: DB) -> Response:
    response = Response(status_code=204)
    end_session(db, request, response)
    return response


@router.get("/me", response_model=MeOut)
def me(user: CurrentUser, db: DB) -> MeOut:
    return build_me(db, user)


# ---------------------------------------------------------------- email code


class EmailStatusOut(BaseModel):
    email: str
    verified: bool
    resend_in: int
    code_minutes: int
    dev_mode: bool  # SMTP not configured: the code is printed in the backend terminal


class CodeIn(BaseModel):
    code: str


class ChangeEmailIn(BaseModel):
    email: EmailStr

    @field_validator("email")
    @classmethod
    def _email(cls, v: str) -> str:
        return v.strip().lower()


def _status(db, user: User) -> EmailStatusOut:
    return EmailStatusOut(
        email=user.email,
        verified=user.email_verified_at is not None,
        resend_in=email_codes.resend_wait(db, user),
        code_minutes=settings.email_code_minutes,
        dev_mode=not settings.email_enabled,
    )


def _unverified(user: User) -> None:
    if user.email_verified_at is not None:
        raise ApiError(409, "Email Anda sudah terverifikasi.")


# dipanggil halaman verifikasi buat tau sisa waktu sebelum boleh kirim ulang kode
@router.get("/email/status", response_model=EmailStatusOut)
def email_status(user: CurrentUser, db: DB) -> EmailStatusOut:
    return _status(db, user)


@router.post("/email/send", response_model=EmailStatusOut)
def email_send(user: CurrentUser, db: DB, tasks: BackgroundTasks) -> EmailStatusOut:
    _unverified(user)
    email_codes.send_code(db, user, tasks)
    return _status(db, user)


@router.post("/email/verify", response_model=MeOut)
def email_verify(body: CodeIn, user: CurrentUser, db: DB) -> MeOut:
    _unverified(user)
    email_codes.check_code(db, user, body.code)
    return build_me(db, user)


@router.put("/email", response_model=EmailStatusOut)
def email_change(body: ChangeEmailIn, user: CurrentUser, db: DB, tasks: BackgroundTasks) -> EmailStatusOut:
    """The prototype's "Ubah" link: fix a mistyped address before it is verified."""
    _unverified(user)
    if body.email != user.email:
        taken = db.execute(select(User.id).where(User.email == body.email)).scalar_one_or_none()
        if taken is not None:
            raise ApiError(409, "Email ini sudah dipakai akun lain.", "email")
        user.email = body.email
        db.commit()
    email_codes.send_code(db, user, tasks, enforce_cooldown=False)
    return _status(db, user)


# ---------------------------------------------------------------- password reset
# OWASP Forgot Password Cheat Sheet: same response whether or not the account exists, random
# single-use token stored hashed, short expiry, and existing sessions ended after the change.
# https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html

RESET_COOLDOWN = timedelta(seconds=60)
RESET_MAX_PER_HOUR = 3
FORGOT_MESSAGE = "Kalau email itu terdaftar, tautan untuk mengatur ulang kata sandi sudah kami kirim. Cek juga folder Spam."


def _reset_hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def _mask_email(email: str) -> str:
    name, _, domain = email.partition("@")
    return f"{name[:2]}{'•' * max(1, len(name) - 2)}@{domain}"


@router.post("/password/forgot")
def forgot_password(body: ForgotIn, db: DB, tasks: BackgroundTasks):
    user = db.execute(select(User).where(User.email == body.email)).scalar_one_or_none()
    if user is not None:
        now = datetime.now(UTC)
        recent = list(
            db.execute(
                select(PasswordReset.created_at)
                .where(PasswordReset.user_id == user.id, PasswordReset.created_at > now - timedelta(hours=1))
                .order_by(PasswordReset.created_at.desc())
            ).scalars()
        )
        # Silent limits (cool-down, 3 per hour): the answer stays the same either way.
        if len(recent) < RESET_MAX_PER_HOUR and (not recent or now - recent[0] > RESET_COOLDOWN):
            # Only the newest link works.
            db.execute(update(PasswordReset).where(PasswordReset.user_id == user.id, PasswordReset.used_at.is_(None)).values(used_at=now))
            token = secrets.token_urlsafe(32)
            db.add(PasswordReset(user_id=user.id, token_hash=_reset_hash(token), created_at=now, expires_at=now + timedelta(minutes=settings.password_reset_minutes)))
            db.commit()
            url = f"{settings.public_url.rstrip('/')}/atur-ulang-kata-sandi?token={token}"
            tasks.add_task(notify.password_reset, user.email, user.full_name, url, settings.password_reset_minutes)
    return {"message": FORGOT_MESSAGE}


def _valid_reset(db, token: str) -> PasswordReset | None:
    row = db.execute(select(PasswordReset).where(PasswordReset.token_hash == _reset_hash(token))).scalar_one_or_none()
    if row is None or row.used_at is not None or row.expires_at < datetime.now(UTC):
        return None
    return row


@router.get("/password/reset")
def check_reset(token: str, db: DB):
    """Lets the page say "link expired" before the user types a new password."""
    row = _valid_reset(db, token)
    if row is None:
        return {"valid": False, "email": None}
    return {"valid": True, "email": _mask_email(db.get(User, row.user_id).email)}


@router.post("/password/reset", status_code=204)
def reset_password(body: ResetIn, db: DB) -> Response:
    row = _valid_reset(db, body.token)
    if row is None:
        raise ApiError(400, "Tautan ini sudah tidak berlaku. Minta tautan baru dari halaman Lupa kata sandi.")
    user = db.get(User, row.user_id)
    now = datetime.now(UTC)
    user.password_hash = hash_password(body.password)
    # Opening the link proves access to the inbox, so the address counts as verified.
    user.email_verified_at = user.email_verified_at or now
    row.used_at = now
    db.execute(delete(UserSession).where(UserSession.user_id == user.id))
    db.commit()
    return Response(status_code=204)


# ---------------------------------------------------------------- Google


def _redirect(path: str) -> RedirectResponse:
    # Relative Location: the browser resolves it against the Next.js origin it called.
    return RedirectResponse(path, status_code=303)


@router.get("/google/start")
async def google_start(
    request: Request,
    intent: Literal["login", "register"] = "login",
    role: Literal["umkm", "volunteer"] | None = None,
    remember: bool = True,
):
    back = "/register" if intent == "register" else "/login"
    if not settings.google_enabled:
        return _redirect(f"{back}?google=unconfigured")
    if intent == "register" and role is None:
        return _redirect("/register?google=pick_role")
    # simpen intent di session sementara, nanti diambil lagi pas google balik ke callback
    request.session["google_intent"] = {"intent": intent, "role": role, "remember": remember}
    redirect_uri = f"{settings.public_url.rstrip('/')}/api/auth/google/callback"
    return await oauth.google.authorize_redirect(request, redirect_uri, prompt="select_account")


def _google_finish(request: Request, info: dict, intent: dict) -> RedirectResponse:
    """DB part of the callback (sync, run in a worker thread)."""
    with SessionLocal() as db:
        sub, email = info["sub"], info["email"].strip().lower()
        user = db.execute(select(User).where(User.google_sub == sub)).scalar_one_or_none()
        if user is None:
            user = db.execute(select(User).where(User.email == email)).scalar_one_or_none()
            if user is not None and user.role != Role.admin:
                # Same verified email: link Google to the existing account. Google has
                # verified the address, so the email code is no longer needed.
                user.google_sub = sub
                user.email_verified_at = user.email_verified_at or datetime.now(UTC)

        # akun admin gak boleh login lewat google, harus pakai email + password
        if user is not None and user.role == Role.admin:
            return _redirect("/login?google=admin")

        if user is None:
            if intent.get("intent") != "register" or intent.get("role") not in ("umkm", "volunteer"):
                return _redirect("/register?google=no_account")
            user = User(
                email=email,
                full_name=(info.get("name") or email.split("@")[0])[:120],
                google_sub=sub,
                role=Role(intent["role"]),
                terms_accepted_at=datetime.now(UTC),
                email_verified_at=datetime.now(UTC),
            )
            db.add(user)
            db.flush()

        me = build_me(db, user)
        response = _redirect(me.home)
        start_session(db, response, request, user, remember=bool(intent.get("remember", True)))
        return response


@router.get("/google/callback")
async def google_callback(request: Request):
    if not settings.google_enabled:
        return _redirect("/login?google=unconfigured")
    intent = request.session.pop("google_intent", None) or {}
    back = "/register" if intent.get("intent") == "register" else "/login"
    try:
        token = await oauth.google.authorize_access_token(request)
    except OAuthError as exc:
        log.warning("Google sign-in failed: %s", exc.error)
        return _redirect(f"{back}?google=failed")
    info = token.get("userinfo") or {}
    # tolak akun google yang email-nya belum diverifikasi sama google sendiri
    if not info.get("email") or not info.get("email_verified"):
        return _redirect(f"{back}?google=unverified")
    return await run_in_threadpool(_google_finish, request, dict(info), intent)
