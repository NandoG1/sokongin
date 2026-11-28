"""Account state shared by /api/auth/me and the post-login redirect."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Role, User, VerificationSubmission
from app.schemas import MeOut, UmkmState, UserOut, VolunteerState


def current_submission(db: Session, user_id: int) -> VerificationSubmission | None:
    return db.execute(
        select(VerificationSubmission).where(
            VerificationSubmission.user_id == user_id, VerificationSubmission.is_current.is_(True)
        )
    ).scalar_one_or_none()


# ngerakit data buat /api/auth/me, isinya beda tergantung role (umkm / relawan)
def build_me(db: Session, user: User) -> MeOut:
    umkm = volunteer = None
    if user.role == Role.umkm:
        sub = current_submission(db, user.id)
        profile = user.umkm_profile
        umkm = UmkmState(
            verification=sub.status.value if sub else "none",
            reject_reason=sub.reject_reason if sub else None,
            reject_note=sub.reject_note if sub else None,
            business_name=(sub.business_name if sub else None) or (profile.business_name if profile else None),
            profile_completed=bool(profile and profile.completed_at),
        )
    elif user.role == Role.volunteer:
        vp = user.volunteer_profile
        volunteer = VolunteerState(
            onboarding_step=vp.onboarding_step if vp else 0,
            onboarding_completed=bool(vp and vp.completed_at),
        )
    me = MeOut(
        user=UserOut(
            id=user.id,
            email=user.email,
            full_name=user.full_name,
            role=user.role.value,
            email_verified=user.email_verified_at is not None,
            has_password=bool(user.password_hash),
            google_linked=bool(user.google_sub),
        ),
        umkm=umkm,
        volunteer=volunteer,
        home="/",
    )
    # home diisi belakangan karena home_path butuh objek MeOut yang udah lengkap
    me.home = home_path(me)
    return me


def home_path(me: MeOut) -> str:
    """Where a signed-in user belongs next. Registration order follows the prototype:
    UMKM: Akun -> Data usaha -> Kode verifikasi; volunteer: Akun -> Kode verifikasi."""
    if me.user.role == "admin":
        return "/admin"
    if me.umkm is not None:
        # umkm yang belum kirim NIK/NIB diarahkan ke form data usaha dulu
        if me.umkm.verification == "none":
            return "/register/data-usaha"
        return "/register/verifikasi" if not me.user.email_verified else "/umkm"
    if me.volunteer is not None:
        if not me.user.email_verified:
            return "/register/verifikasi"
        return "/relawan" if me.volunteer.onboarding_completed else "/relawan/onboarding"
    return "/"
