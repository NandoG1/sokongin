from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.middleware.sessions import SessionMiddleware

from app.config import get_settings
from app.routers import admin, auth, meta, opportunities, projects, umkm, volunteer, volunteer_ai

settings = get_settings()

app = FastAPI(title="Sokongin API", version="0.1.0")

# Only holds the short-lived Google OAuth state (CSRF protection for the callback).
# The login session itself is the separate sokongin_session cookie, see app/security.py.
app.add_middleware(
    SessionMiddleware,
    secret_key=settings.secret_key,
    session_cookie="sokongin_oauth",
    max_age=600,
    same_site="lax",
    https_only=settings.cookie_secure,
)


@app.exception_handler(RequestValidationError)
async def validation_error(request: Request, exc: RequestValidationError):
    """Turn Pydantic errors into {message, field} like every other API error."""
    errors = exc.errors()
    # cuma ambil error pertama aja, biar di frontend nampilinnya satu-satu per field
    first = errors[0] if errors else {}
    loc = [str(p) for p in first.get("loc", []) if p not in ("body", "query", "path")]
    msg = str(first.get("msg", ""))
    if msg.startswith("Value error, "):
        msg = msg.removeprefix("Value error, ")
    elif loc[:1] == ["email"]:
        msg = "Format email tidak valid."
    else:
        msg = "Periksa kembali isian Anda."
    return JSONResponse(status_code=422, content={"detail": {"message": msg, "field": ".".join(loc) or None}})


# daftarin semua router di sini, kalau nambah modul baru jangan lupa ditambahin juga
for r in (auth.router, umkm.router, projects.router, volunteer.router, volunteer_ai.router, opportunities.router, admin.router, meta.router):
    app.include_router(r)
