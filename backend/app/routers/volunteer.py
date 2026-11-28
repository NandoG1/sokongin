"""Volunteer onboarding (prototype screen v-onboard, 6 steps).

Each step is saved as soon as the volunteer presses "Lanjut", so nothing is lost if they
leave halfway; `onboarding_step` remembers the furthest step reached.
"""

from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, Query
from sqlalchemy import delete, select

from app.deps import DB, ApiError, VolunteerUser
from app.models import ItemType, Skill, User, VolunteerItem, VolunteerProfile, VolunteerSkill
from app.schemas import BasicsIn, GoalsIn, ItemOut, ItemsIn, OnboardingOut, SkillsIn

router = APIRouter(prefix="/api/volunteer", tags=["volunteer"])

LAST_STEP = 5
NextStep = Annotated[int | None, Query(ge=0, le=LAST_STEP)]


def _profile(db, user: User) -> VolunteerProfile:
    vp = user.volunteer_profile
    if vp is None:
        vp = VolunteerProfile(user_id=user.id, onboarding_step=0)
        db.add(vp)
        db.flush()
    return vp


def _advance(vp: VolunteerProfile, next_step: int | None) -> None:
    # pakai max biar step-nya gak mundur kalau relawan balik edit langkah sebelumnya
    if next_step is not None:
        vp.onboarding_step = max(vp.onboarding_step or 0, next_step)


def _item_out(i: VolunteerItem) -> ItemOut:
    return ItemOut(id=i.id, title=i.title, description=i.description, year=i.year, role=i.role,
                   domain=i.domain, issuer=i.issuer, url=i.url)


@router.get("/onboarding", response_model=OnboardingOut)
def get_onboarding(user: VolunteerUser, db: DB) -> OnboardingOut:
    vp = user.volunteer_profile
    items = db.execute(
        select(VolunteerItem).where(VolunteerItem.volunteer_id == user.id).order_by(VolunteerItem.position, VolunteerItem.id)
    ).scalars().all()
    skills = db.execute(
        select(VolunteerSkill.skill_id)
        .where(VolunteerSkill.volunteer_id == user.id, VolunteerSkill.claimed.is_(True))
        .order_by(VolunteerSkill.created_at)
    ).scalars().all()
    # item dikelompokin per tipe (experience / portfolio / certificate) buat tiap tab di form
    grouped: dict[str, list[ItemOut]] = {t.value: [] for t in ItemType}
    for it in items:
        grouped[it.type.value].append(_item_out(it))
    return OnboardingOut(
        step=vp.onboarding_step if vp else 0,
        completed=bool(vp and vp.completed_at),
        basics={
            "city": vp.city if vp else None,
            "languages": (vp.languages if vp else None) or [],
            "hours_per_week": vp.hours_per_week if vp else None,
            "work_mode": vp.work_mode if vp else None,
            "available_from": vp.available_from.isoformat() if vp and vp.available_from else None,
            "available_until": vp.available_until.isoformat() if vp and vp.available_until else None,
        },
        goals={
            "target_role": vp.target_role if vp else None,
            "skills_to_learn": (vp.skills_to_learn if vp else None) or [],
            "domains_of_interest": (vp.domains_of_interest if vp else None) or [],
            "motives": {
                "values": vp.motive_values if vp else None,
                "understanding": vp.motive_understanding if vp else None,
                "career": vp.motive_career if vp else None,
                "social": vp.motive_social if vp else None,
            },
        },
        skills=list(skills),
        items=grouped,
    )


@router.put("/basics", response_model=OnboardingOut)
def put_basics(body: BasicsIn, user: VolunteerUser, db: DB, next_step: NextStep = None) -> OnboardingOut:
    vp = _profile(db, user)
    for field, value in body.model_dump().items():
        setattr(vp, field, value)
    _advance(vp, next_step)
    db.commit()
    db.refresh(user)
    return get_onboarding(user, db)


@router.put("/items/{item_type}", response_model=OnboardingOut)
def put_items(item_type: ItemType, body: ItemsIn, user: VolunteerUser, db: DB,
              next_step: NextStep = None) -> OnboardingOut:
    """Replace the list of one item type. Items keep their id when sent back with it, so
    later pipeline outputs that reference an item id stay valid."""
    if item_type != ItemType.certificate:
        for idx, it in enumerate(body.items):
            if it.year is None:
                raise ApiError(422, "Tahun wajib diisi.", f"items.{idx}.year")
            if it.role is None:
                raise ApiError(422, "Pilih peran Anda.", f"items.{idx}.role")
            if not it.description or len(it.description) < 10:
                raise ApiError(422, "Ceritakan apa yang Anda lakukan, minimal satu kalimat.", f"items.{idx}.description")

    existing = {
        i.id: i
        for i in db.execute(
            select(VolunteerItem).where(VolunteerItem.volunteer_id == user.id, VolunteerItem.type == item_type)
        ).scalars()
    }
    keep: set[int] = set()
    for pos, it in enumerate(body.items):
        row = existing.get(it.id) if it.id is not None else None
        if row is None:
            row = VolunteerItem(volunteer_id=user.id, type=item_type)
            db.add(row)
        row.title, row.description, row.year = it.title, it.description, it.year
        row.role = it.role if item_type != ItemType.certificate else None
        row.domain = it.domain if item_type == ItemType.portfolio else None
        row.issuer = it.issuer if item_type == ItemType.certificate else None
        row.url = it.url
        row.position = pos
        if row.id is not None:
            keep.add(row.id)
    # item yang gak dikirim balik dari frontend berarti udah dihapus user
    for item_id, row in existing.items():
        if item_id not in keep:
            db.delete(row)

    vp = _profile(db, user)
    _advance(vp, next_step)
    db.commit()
    db.refresh(user)
    return get_onboarding(user, db)


@router.put("/skills", response_model=OnboardingOut)
def put_skills(body: SkillsIn, user: VolunteerUser, db: DB, next_step: NextStep = None) -> OnboardingOut:
    wanted = list(dict.fromkeys(body.skill_ids))
    known = set(db.execute(select(Skill.id).where(Skill.id.in_(wanted))).scalars()) if wanted else set()
    if len(known) != len(wanted):
        raise ApiError(422, "Ada keahlian yang tidak ada di daftar.", "skill_ids")
    # A row can be claimed (typed by the volunteer), evidenced (found by the analysis) or both.
    rows = {r.skill_id: r for r in db.execute(select(VolunteerSkill).where(VolunteerSkill.volunteer_id == user.id)).scalars()}
    for sid, row in rows.items():
        row.claimed = sid in wanted
        # skill yang di-uncheck tapi ada buktinya dari analisis AI tetap disimpen
        if not row.claimed and row.status != "evidenced":
            db.delete(row)
    for sid in wanted:
        if sid not in rows:
            db.add(VolunteerSkill(volunteer_id=user.id, skill_id=sid, status="claimed", claimed=True))
    vp = _profile(db, user)
    _advance(vp, next_step)
    db.commit()
    db.refresh(user)
    return get_onboarding(user, db)


@router.put("/goals", response_model=OnboardingOut)
def put_goals(body: GoalsIn, user: VolunteerUser, db: DB, next_step: NextStep = None) -> OnboardingOut:
    skill_ids = set(db.execute(select(Skill.id)).scalars())
    learn = list(dict.fromkeys(body.skills_to_learn))
    if any(s not in skill_ids for s in learn):
        raise ApiError(422, "Ada keahlian yang tidak ada di daftar.", "skills_to_learn")
    vp = _profile(db, user)
    vp.target_role = body.target_role
    vp.skills_to_learn = learn
    vp.domains_of_interest = body.domains_of_interest
    vp.motive_values = body.motives.values
    vp.motive_understanding = body.motives.understanding
    vp.motive_career = body.motives.career
    vp.motive_social = body.motives.social
    _advance(vp, next_step)
    db.commit()
    db.refresh(user)
    return get_onboarding(user, db)


@router.post("/onboarding/complete", response_model=OnboardingOut)
def complete(user: VolunteerUser, db: DB) -> OnboardingOut:
    vp = user.volunteer_profile
    # cek ulang semua langkah wajib sebelum onboarding ditandai selesai
    if vp is None or not (vp.city and vp.hours_per_week and vp.work_mode and vp.languages):
        raise ApiError(422, "Lengkapi langkah Dasar & ketersediaan dulu.", "step:0")
    has_evidence = db.scalar(
        select(VolunteerItem.id).where(
            VolunteerItem.volunteer_id == user.id,
            VolunteerItem.type.in_([ItemType.experience, ItemType.portfolio]),
        ).limit(1)
    )
    if not has_evidence:
        raise ApiError(422, "Tambahkan minimal satu pengalaman atau proyek portofolio.", "step:1")
    if not (vp.target_role and vp.domains_of_interest and vp.motive_values):
        raise ApiError(422, "Lengkapi langkah Tujuan dulu.", "step:4")
    vp.onboarding_step = LAST_STEP
    if vp.completed_at is None:
        vp.completed_at = datetime.now(UTC)
    db.commit()
    db.refresh(user)
    return get_onboarding(user, db)
