from typing import Annotated

from fastapi import Depends, HTTPException, Request
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import Role, User
from app.security import user_from_request

DB = Annotated[Session, Depends(get_db)]


class ApiError(HTTPException):
    """HTTP error with a user-facing Indonesian message and, optionally, the form field
    it belongs to, so the web app can show it next to that input."""

    def __init__(self, status_code: int, message: str, field: str | None = None):
        super().__init__(status_code=status_code, detail={"message": message, "field": field})


def current_user(request: Request, db: DB) -> User:
    # ambil user dari cookie session, kalau gak ada / expired langsung 401
    user = user_from_request(db, request)
    if user is None:
        raise ApiError(401, "Sesi Anda sudah berakhir. Silakan masuk lagi.")
    return user


CurrentUser = Annotated[User, Depends(current_user)]


# bikin dependency buat ngecek role user, sekalian cek email udah diverifikasi atau belum
def require_role(role: Role, *, verified: bool = True):
    def checker(user: CurrentUser) -> User:
        if user.role != role:
            raise ApiError(403, "Halaman ini bukan untuk jenis akun Anda.")
        if verified and user.email_verified_at is None:
            raise ApiError(403, "Verifikasi email Anda dulu dengan kode yang kami kirim.")
        return user

    return checker


UmkmUser = Annotated[User, Depends(require_role(Role.umkm))]
# Registration step 2 (NIK/NIB) comes before the email code in the prototype's order.
UmkmUnverifiedOk = Annotated[User, Depends(require_role(Role.umkm, verified=False))]
VolunteerUser = Annotated[User, Depends(require_role(Role.volunteer))]
AdminUser = Annotated[User, Depends(require_role(Role.admin))]
