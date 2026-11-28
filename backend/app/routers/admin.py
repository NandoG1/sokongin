"""Admin: UMKM verification queue (prototype screens a-queue and a-detail)."""

from datetime import UTC, datetime, timedelta
from typing import Literal

from fastapi import APIRouter, BackgroundTasks
from fastapi.responses import FileResponse
from sqlalchemy import and_, func, or_, select
from sqlalchemy.orm import Session, joinedload

from app import notify
from app import options as opt
from app.checks import Check, nib_check, nik_checks
from app.deps import DB, AdminUser, ApiError
from app.models import (
    UmkmProfile,
    User,
    VerificationAction,
    VerificationEvent,
    VerificationStatus,
    VerificationSubmission,
)
from app.schemas import ApproveIn, RejectIn
from app.storage import resolve

router = APIRouter(prefix="/api/admin", tags=["admin"])

Sub = VerificationSubmission


# NIK disensor di halaman antrean, cuma 4 digit depan & 4 digit belakang yang kelihatan
def mask_nik(n: str) -> str:
    return f"{n[:4]} •••• •••• {n[12:]}" if len(n) == 16 else n


def mask_nib(n: str) -> str:
    return f"{n[:4]} •••• ••{n[10:]}" if len(n) == 13 else n


def _duplicates(db: Session, sub: Sub) -> list[Check]:
    """Is this NIK / NIB also on another account's current submission?"""
    out = []
    for field, label in ((Sub.nik, "NIK"), (Sub.nib, "NIB")):
        value = sub.nik if label == "NIK" else sub.nib
        others = db.scalar(
            select(func.count()).where(field == value, Sub.is_current.is_(True), Sub.user_id != sub.user_id)
        )
        out.append(
            Check(True, f"{label} belum dipakai akun lain")
            if not others
            else Check(False, f"{label} yang sama dipakai {others} akun UMKM lain")
        )
    return out


def _checks(db: Session, sub: Sub, profile: UmkmProfile | None) -> list[Check]:
    checks = nik_checks(sub.nik, profile.province_code if profile else None)
    checks.append(nib_check(sub.nib))
    checks.extend(_duplicates(db, sub))
    checks.append(
        Check(True, f"Foto KTP terbaca ({sub.ktp_width}×{sub.ktp_height} px)")
        if sub.ktp_width
        else Check(None, "Ukuran foto KTP tidak tercatat")
    )
    return checks


@router.get("/verifications")
def list_verifications(
    admin: AdminUser,
    db: DB,
    status: Literal["pending", "approved", "rejected", "all"] = "pending",
    q: str = "",
):
    # yang masuk antrean cuma pengajuan terbaru dari akun yang email-nya udah verified
    base = (
        select(Sub)
        .join(User, User.id == Sub.user_id)
        .where(Sub.is_current.is_(True), User.email_verified_at.is_not(None))
        .options(joinedload(Sub.user).joinedload(User.umkm_profile))
    )
    if status != "all":
        base = base.where(Sub.status == VerificationStatus(status))
    q = q.strip()
    if q:
        digits = "".join(ch for ch in q if ch.isdigit())
        conds = [Sub.business_name.ilike(f"%{q}%"), Sub.owner_name.ilike(f"%{q}%")]
        # cari pakai NIK/NIB baru jalan kalau minimal 4 angka, biar hasilnya gak kebanyakan
        if len(digits) >= 4:
            conds += [Sub.nik.startswith(digits), Sub.nib.startswith(digits)]
        base = base.where(or_(*conds))
    order = Sub.submitted_at.asc() if status == "pending" else func.coalesce(Sub.reviewed_at, Sub.submitted_at).desc()
    rows = db.execute(base.order_by(order).limit(200)).scalars().unique().all()

    now = datetime.now(UTC)
    week_ago = now - timedelta(days=7)
    current = and_(Sub.is_current.is_(True), Sub.user_id.in_(select(User.id).where(User.email_verified_at.is_not(None))))
    pending = db.scalar(select(func.count()).where(current, Sub.status == VerificationStatus.pending)) or 0
    approved_week = db.scalar(
        select(func.count()).where(current, Sub.status == VerificationStatus.approved, Sub.reviewed_at >= week_ago)
    ) or 0
    rejected_week = db.scalar(
        select(func.count()).where(current, Sub.status == VerificationStatus.rejected, Sub.reviewed_at >= week_ago)
    ) or 0
    avg_seconds = db.scalar(
        select(func.avg(func.extract("epoch", Sub.reviewed_at - Sub.submitted_at))).where(
            and_(Sub.reviewed_at.is_not(None), Sub.reviewed_at >= now - timedelta(days=30))
        )
    )

    items = []
    # TODO: _checks di sini jalan per baris (ada query duplikat NIK/NIB), bisa lambat kalau antreannya udah banyak
    for s in rows:
        profile = s.user.umkm_profile
        notes = sum(1 for c in _checks(db, s, profile) if c.ok is False) if s.status == VerificationStatus.pending else 0
        items.append(
            {
                "id": s.id,
                "code": s.code,
                "business_name": s.business_name,
                "owner_name": s.owner_name,
                "sector": opt.label(opt.SECTORS, profile.sector) if profile else None,
                "city": profile.city if profile else None,
                "nik_masked": mask_nik(s.nik),
                "nib_masked": mask_nib(s.nib),
                "submitted_at": s.submitted_at,
                "reviewed_at": s.reviewed_at,
                "status": s.status.value,
                "notes": notes,
            }
        )
    return {
        "counts": {
            "pending": pending,
            "approved_week": approved_week,
            "rejected_week": rejected_week,
            "avg_review_hours": round(float(avg_seconds) / 3600, 1) if avg_seconds is not None else None,
        },
        "items": items,
    }


def _get(db: Session, sub_id: int) -> Sub:
    sub = db.execute(
        select(Sub).where(Sub.id == sub_id).options(joinedload(Sub.user).joinedload(User.umkm_profile))
    ).scalar_one_or_none()
    if sub is None:
        raise ApiError(404, "Pengajuan tidak ditemukan.")
    return sub


@router.get("/verifications/{sub_id}")
def get_verification(sub_id: int, admin: AdminUser, db: DB):
    sub = _get(db, sub_id)
    profile = sub.user.umkm_profile
    # History across all of this UMKM's submissions, oldest first.
    events = db.execute(
        select(VerificationEvent)
        .join(Sub, Sub.id == VerificationEvent.submission_id)
        .where(Sub.user_id == sub.user_id)
        .options(joinedload(VerificationEvent.actor))
        .order_by(VerificationEvent.created_at, VerificationEvent.id)
    ).scalars().all()
    attempts = db.scalar(select(func.count()).where(Sub.user_id == sub.user_id)) or 1
    return {
        "id": sub.id,
        "code": sub.code,
        "is_current": sub.is_current,
        "status": sub.status.value,
        "business_name": sub.business_name,
        "owner_name": sub.owner_name,
        "account_name": sub.user.full_name,
        "email": sub.user.email,
        "nik": sub.nik,
        "nib": sub.nib,
        "sector": opt.label(opt.SECTORS, profile.sector) if profile else None,
        "province": opt.label(opt.PROVINCES, profile.province_code) if profile else None,
        "city": profile.city if profile else None,
        "description": profile.description if profile else None,
        "submitted_at": sub.submitted_at,
        "reviewed_at": sub.reviewed_at,
        "reviewer_name": sub.reviewer.full_name if sub.reviewer else None,
        "reject_reason": sub.reject_reason,
        "reject_note": sub.reject_note,
        "attempt": attempts,
        "ktp": {
            "url": f"/api/admin/verifications/{sub.id}/ktp",
            "name": sub.ktp_original_name,
            "mime": sub.ktp_mime,
            "size": sub.ktp_size,
            "width": sub.ktp_width,
            "height": sub.ktp_height,
        },
        "checks": [c.as_dict() for c in _checks(db, sub, profile)],
        "history": [
            {
                "action": e.action.value,
                "actor_name": e.actor.full_name if e.actor else None,
                "actor_is_owner": e.actor_id == sub.user_id,
                "reason": e.reason,
                "note": e.note,
                "created_at": e.created_at,
            }
            for e in events
        ],
    }


@router.get("/verifications/{sub_id}/ktp")
def get_ktp(sub_id: int, admin: AdminUser, db: DB):
    sub = _get(db, sub_id)
    # foto KTP gak ditaruh di folder public, jadi harus lewat endpoint ini (cuma admin yang bisa)
    path = resolve(sub.ktp_path)
    if not path.is_file():
        raise ApiError(404, "File KTP tidak ditemukan di server.")
    return FileResponse(
        path,
        media_type=sub.ktp_mime,
        headers={"Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff"},
    )


def _decide(db: Session, admin: User, sub: Sub, status: VerificationStatus, action: VerificationAction,
            reason: str | None = None, note: str | None = None):
    if not sub.is_current:
        raise ApiError(409, "Pengajuan ini sudah diganti dengan pengajuan yang lebih baru.")
    sub.status = status
    sub.reject_reason = reason
    sub.reject_note = note
    # kalau di-reset ke pending, data reviewer-nya dikosongin lagi
    if status == VerificationStatus.pending:
        sub.reviewed_at = None
        sub.reviewed_by = None
    else:
        sub.reviewed_at = datetime.now(UTC)
        sub.reviewed_by = admin.id
    db.add(VerificationEvent(submission_id=sub.id, actor_id=admin.id, action=action, reason=reason, note=note))
    db.commit()
    db.expire_all()  # reload relationships (reviewer, history) on the next read


@router.post("/verifications/{sub_id}/approve")
def approve(sub_id: int, body: ApproveIn, admin: AdminUser, db: DB, tasks: BackgroundTasks):
    sub = _get(db, sub_id)
    if sub.status != VerificationStatus.pending:
        raise ApiError(409, "Hanya pengajuan berstatus menunggu yang bisa disetujui.")
    if not (body.nik_matches_ktp and body.nib_active):
        raise ApiError(422, "Centang kedua pemeriksaan manual sebelum menyetujui.")
    owner = (sub.user.email, sub.user.full_name, sub.business_name)
    _decide(db, admin, sub, VerificationStatus.approved, VerificationAction.approved)
    tasks.add_task(notify.verification_approved, *owner)
    return get_verification(sub_id, admin, db)


@router.post("/verifications/{sub_id}/reject")
def reject(sub_id: int, body: RejectIn, admin: AdminUser, db: DB, tasks: BackgroundTasks):
    sub = _get(db, sub_id)
    if sub.status != VerificationStatus.pending:
        raise ApiError(409, "Hanya pengajuan berstatus menunggu yang bisa ditolak.")
    owner = (sub.user.email, sub.user.full_name, sub.business_name)
    _decide(db, admin, sub, VerificationStatus.rejected, VerificationAction.rejected, body.reason, body.note)
    tasks.add_task(notify.verification_rejected, *owner, body.reason, body.note)
    return get_verification(sub_id, admin, db)


@router.post("/verifications/{sub_id}/reset")
def reset(sub_id: int, admin: AdminUser, db: DB):
    """"Batalkan persetujuan" / "Kembalikan ke antrean"."""
    sub = _get(db, sub_id)
    if sub.status == VerificationStatus.pending:
        raise ApiError(409, "Pengajuan ini sudah ada di antrean.")
    _decide(db, admin, sub, VerificationStatus.pending, VerificationAction.reset)
    return get_verification(sub_id, admin, db)
