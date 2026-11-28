"""UMKM side: NIK/NIB verification submission and the business profile."""

from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, File, Form, UploadFile
from sqlalchemy import func, select

from app.checks import NIB_RE, NIK_RE
from app.deps import DB, ApiError, UmkmUnverifiedOk, UmkmUser
from app.models import (
    UmkmProfile,
    VerificationAction,
    VerificationEvent,
    VerificationStatus,
    VerificationSubmission,
)
from app.schemas import SubmissionOut, UmkmProfileIn, UmkmProfileOut, VerificationOut
from app.state import current_submission
from app.storage import save_ktp

router = APIRouter(prefix="/api/umkm", tags=["umkm"])


def _submission_out(sub: VerificationSubmission) -> SubmissionOut:
    return SubmissionOut(
        code=sub.code,
        status=sub.status.value,
        business_name=sub.business_name,
        owner_name=sub.owner_name,
        nik=sub.nik,
        nib=sub.nib,
        ktp_name=sub.ktp_original_name,
        ktp_size=sub.ktp_size,
        submitted_at=sub.submitted_at,
        reviewed_at=sub.reviewed_at,
        reject_reason=sub.reject_reason,
        reject_note=sub.reject_note,
    )


@router.get("/verification", response_model=VerificationOut)
def get_verification(user: UmkmUnverifiedOk, db: DB) -> VerificationOut:
    sub = current_submission(db, user.id)
    attempts = db.scalar(select(func.count()).where(VerificationSubmission.user_id == user.id)) or 0
    return VerificationOut(
        status=sub.status.value if sub else "none",
        submission=_submission_out(sub) if sub else None,
        attempts=attempts,
    )


@router.post("/verification", response_model=VerificationOut, status_code=201)
def submit_verification(
    user: UmkmUnverifiedOk,
    db: DB,
    business_name: Annotated[str, Form(max_length=160)],
    nik: Annotated[str, Form(max_length=40)],
    nib: Annotated[str, Form(max_length=40)],
    consent: Annotated[bool, Form()] = False,
    owner_name: Annotated[str | None, Form(max_length=120)] = None,
    ktp: Annotated[UploadFile | None, File()] = None,
) -> VerificationOut:
    """First submission (registration step 2) or a resubmission after rejection."""
    previous = current_submission(db, user.id)
    # kirim ulang cuma boleh kalau pengajuan sebelumnya ditolak
    if previous is not None and previous.status != VerificationStatus.rejected:
        raise ApiError(409, "Data usaha Anda sudah terkirim dan sedang/selesai diperiksa.")

    business_name = " ".join(business_name.split())
    owner = " ".join((owner_name or user.full_name).split())
    # hapus semua spasi, jadi input "3201 0101 ..." tetap kebaca 16 digit
    nik = "".join(nik.split())
    nib = "".join(nib.split())

    if len(business_name) < 2:
        raise ApiError(422, "Nama usaha wajib diisi.", "business_name")
    if len(owner) < 2:
        raise ApiError(422, "Tulis nama pemilik sesuai KTP.", "owner_name")
    if not NIK_RE.match(nik):
        raise ApiError(422, f"NIK harus 16 digit angka (sekarang {len(nik)}).", "nik")
    if not NIB_RE.match(nib):
        raise ApiError(422, f"NIB harus 13 digit angka (sekarang {len(nib)}).", "nib")
    if not consent:
        raise ApiError(422, "Centang pernyataan ini untuk melanjutkan.", "consent")

    has_file = ktp is not None and (ktp.filename or ktp.size)
    if has_file:
        stored = save_ktp(ktp)
        ktp_fields = dict(
            ktp_path=stored.rel_path,
            ktp_mime=stored.mime,
            ktp_size=stored.size,
            ktp_original_name=stored.original_name,
            ktp_width=stored.width,
            ktp_height=stored.height,
        )
    elif previous is not None:
        # Resubmission without a new photo keeps the earlier one.
        ktp_fields = dict(
            ktp_path=previous.ktp_path,
            ktp_mime=previous.ktp_mime,
            ktp_size=previous.ktp_size,
            ktp_original_name=previous.ktp_original_name,
            ktp_width=previous.ktp_width,
            ktp_height=previous.ktp_height,
        )
    else:
        raise ApiError(422, "Unggah foto KTP untuk verifikasi.", "ktp")

    # pengajuan lama dinonaktifin dulu + flush, kalau nggak bentrok sama unique index uq_verification_current
    if previous is not None:
        previous.is_current = False
        db.flush()

    sub = VerificationSubmission(
        user_id=user.id,
        business_name=business_name,
        owner_name=owner,
        nik=nik,
        nib=nib,
        consent_at=datetime.now(UTC),
        status=VerificationStatus.pending,
        **ktp_fields,
    )
    db.add(sub)
    db.flush()
    db.add(VerificationEvent(submission_id=sub.id, actor_id=user.id, action=VerificationAction.submitted))

    # Seed the business profile name so the profile form starts pre-filled.
    profile = user.umkm_profile or UmkmProfile(user_id=user.id)
    if not profile.business_name:
        profile.business_name = business_name
    db.add(profile)
    db.commit()
    db.refresh(sub)
    return get_verification(user, db)


@router.get("/profile", response_model=UmkmProfileOut)
def get_profile(user: UmkmUser, db: DB) -> UmkmProfileOut:
    p = user.umkm_profile
    if p is None:
        sub = current_submission(db, user.id)
        return UmkmProfileOut(
            business_name=sub.business_name if sub else None,
            sector=None, province_code=None, city=None, description=None, team_size=None,
            orders_per_day=None, sales_channels=[], devices=[], completed=False,
        )
    return UmkmProfileOut(
        business_name=p.business_name,
        sector=p.sector,
        province_code=p.province_code,
        city=p.city,
        description=p.description,
        team_size=p.team_size,
        orders_per_day=p.orders_per_day,
        sales_channels=p.sales_channels or [],
        devices=p.devices or [],
        completed=p.completed_at is not None,
    )


@router.put("/profile", response_model=UmkmProfileOut)
def put_profile(body: UmkmProfileIn, user: UmkmUser, db: DB) -> UmkmProfileOut:
    p = user.umkm_profile or UmkmProfile(user_id=user.id)
    # nama field di schema sama persis kayak kolom di model, jadi bisa langsung setattr
    for field, value in body.model_dump().items():
        setattr(p, field, value)
    if p.completed_at is None:
        p.completed_at = datetime.now(UTC)
    db.add(p)
    db.commit()
    db.refresh(user)
    return get_profile(user, db)
