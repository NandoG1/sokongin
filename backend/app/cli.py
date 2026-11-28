"""Maintenance commands.

    uv run python -m app.cli create-db       # create the database named in DATABASE_URL
    uv run python -m app.cli create-admin    # create (or reset) an admin account
"""

import argparse
import getpass
import sys
from datetime import UTC, datetime

import psycopg
from psycopg import sql
from sqlalchemy import select
from sqlalchemy.engine import make_url

from app.config import get_settings
from app.db import SessionLocal
from app.models import Role, User
from app.security import hash_password


def create_db() -> None:
    url = make_url(get_settings().database_url)
    name = url.database
    conninfo = dict(host=url.host or "127.0.0.1", port=url.port or 5432, user=url.username,
                    password=url.password, dbname="postgres")
    # konek ke db "postgres" dulu, soalnya db tujuannya kan belum ada. autocommit wajib buat CREATE DATABASE
    with psycopg.connect(**conninfo, autocommit=True) as conn:
        exists = conn.execute("SELECT 1 FROM pg_database WHERE datname = %s", (name,)).fetchone()
        if exists:
            print(f"Database '{name}' sudah ada.")
            return
        conn.execute(sql.SQL("CREATE DATABASE {}").format(sql.Identifier(name)))
        print(f"Database '{name}' dibuat.")


def create_admin(email: str | None, name: str | None, password_stdin: bool) -> None:
    email = (email or input("Email admin: ")).strip().lower()
    name = (name or input("Nama tampilan [Tim Verifikasi]: ")).strip() or "Tim Verifikasi"
    if password_stdin:
        password = sys.stdin.readline().rstrip("\r\n")
    else:
        password = getpass.getpass("Kata sandi (min. 8 karakter): ")
        if password != getpass.getpass("Ulangi kata sandi: "):
            sys.exit("Kata sandi tidak sama.")
    if len(password) < 8:
        sys.exit("Kata sandi minimal 8 karakter.")

    with SessionLocal() as db:
        user = db.execute(select(User).where(User.email == email)).scalar_one_or_none()
        if user is not None and user.role != Role.admin:
            sys.exit(f"{email} sudah dipakai akun {user.role.value}. Pakai email lain.")
        if user is None:
            # admin langsung dianggap email-nya terverifikasi, gak perlu kode 6 digit
            user = User(email=email, role=Role.admin, terms_accepted_at=datetime.now(UTC), email_verified_at=datetime.now(UTC))
            db.add(user)
            action = "dibuat"
        else:
            action = "diperbarui"
        user.full_name = name
        user.password_hash = hash_password(password)
        db.commit()
    print(f"Akun admin {email} {action}. Masuk di /login.")


def gemini_check() -> None:
    """Check GEMINI_API_KEY and GEMINI_MODEL: list usable models and make one tiny JSON call."""
    settings = get_settings()
    if not settings.gemini_api_key:
        sys.exit("GEMINI_API_KEY belum diisi di backend/.env.")
    from google import genai

    client = genai.Client(api_key=settings.gemini_api_key)
    try:
        names = sorted(
            m.name.removeprefix("models/")
            for m in client.models.list()
            if "generateContent" in (getattr(m, "supported_actions", None) or [])
        )
    except Exception as exc:  # noqa: BLE001
        sys.exit(f"Gagal memakai API key: {exc}")
    chosen = {settings.gemini_model, settings.gemini_fallback_model}
    print("Model yang bisa dipakai dengan key ini (* = dipakai):")
    for n in names:
        print(("  * " if n in chosen else "    ") + n)
    for var, value in (("GEMINI_MODEL", settings.gemini_model), ("GEMINI_FALLBACK_MODEL", settings.gemini_fallback_model)):
        if value and value not in names:
            sys.exit(f"\n{var}={value} tidak ada di daftar. Pilih salah satu di atas.")

    import time

    from app.ai import AiError, generate_json_ex

    print()
    schema = {"type": "object", "properties": {"ok": {"type": "boolean"}}, "required": ["ok"]}
    for label, model in (("utama", settings.gemini_model), ("cadangan", settings.gemini_fallback_model)):
        if not model:
            continue
        start = time.monotonic()
        try:
            # fallback="" biar tiap model dites sendiri-sendiri, gak lompat ke model cadangan
            out, used = generate_json_ex("Reply in JSON.", ["Return ok=true."], schema, model=model, fallback="")
            print(f"Model {label} {used}: berhasil dalam {time.monotonic() - start:.1f} detik {out}")
        except AiError as exc:
            print(f"Model {label} {model}: gagal setelah {time.monotonic() - start:.1f} detik ({exc})")


def main() -> None:
    parser = argparse.ArgumentParser(prog="python -m app.cli")
    sub = parser.add_subparsers(dest="cmd", required=True)
    sub.add_parser("gemini-check", help="Check the Gemini API key and model")
    sub.add_parser("create-db", help="Create the database named in DATABASE_URL")
    p = sub.add_parser("create-admin", help="Create or reset an admin account")
    p.add_argument("--email")
    p.add_argument("--name")
    p.add_argument("--password-stdin", action="store_true", help="Read the password from stdin (for scripts)")
    args = parser.parse_args()
    if args.cmd == "gemini-check":
        gemini_check()
    elif args.cmd == "create-db":
        create_db()
    else:
        create_admin(args.email, args.name, args.password_stdin)


if __name__ == "__main__":
    main()
