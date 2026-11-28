"""Volunteer side of matching (prototype v-dash, v-explore, v-opp, v-invites)."""

from datetime import UTC, date, datetime, timedelta

from fastapi import APIRouter, BackgroundTasks
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app import matching, notify
from app.analysis import level
from app import options as opt
from app.deps import DB, ApiError, VolunteerUser
from app.models import Invitation, MatchEvent, Project, ProjectRole, User, VolunteerProfile
from app.schemas import AcceptIn, DeclineIn, PauseIn

router = APIRouter(prefix="/api/volunteer", tags=["volunteer-matching"])

MAX_PAUSE_DAYS = 180


def _profile(db: Session, user: User) -> VolunteerProfile | None:
    return db.get(VolunteerProfile, user.id)


@router.get("/opportunities")
def opportunities(user: VolunteerUser, db: DB, belajar: bool = False):
    """Open roles ranked for this volunteer. `belajar` keeps only roles that practise a skill
    from their "ingin dipelajari" list (prototype filter chip)."""
    matching.expire_invitations(db)
    vp = _profile(db, user)
    ready = bool(vp and vp.completed_at)
    items = matching.opportunities_for(db, user.id) if ready else []
    if belajar:
        items = [i for i in items if i["practice"]]
    waiting = db.scalar(select(func.count()).where(Invitation.volunteer_id == user.id, Invitation.status == "sent")) or 0
    return {
        "profile_ready": ready,
        "paused_until": vp.invites_paused_until if vp and vp.invites_paused_until and vp.invites_paused_until >= date.today() else None,
        "invites_waiting": waiting,
        "items": items,
    }


def _role_for_volunteer(db: Session, user: User, role_id: int) -> tuple[Project, ProjectRole, Invitation | None]:
    role = db.get(ProjectRole, role_id)
    if role is None:
        raise ApiError(404, "Proyek tidak ditemukan.")
    project = db.get(Project, role.project_id)
    inv = db.execute(select(Invitation).where(Invitation.role_id == role.id, Invitation.volunteer_id == user.id)).scalar_one_or_none()
    # Invited volunteers keep access to the page (to see the answer / contacts) after it closes.
    if project is None or (project.status != "published" and inv is None):
        raise ApiError(404, "Proyek ini sudah tidak dibuka.")
    return project, role, inv


@router.get("/opportunities/{role_id}")
def opportunity(role_id: int, user: VolunteerUser, db: DB):
    """v-opp: what the work is, required skills vs mine, what I gain, the invitation."""
    matching.expire_invitations(db)
    project, role, inv = _role_for_volunteer(db, user, role_id)
    labels = matching.skill_labels(db)
    rc = matching.role_ctx(db, project, role, labels)
    v = matching.load_volunteers(db, [user.id]).get(user.id)
    if v is None:
        raise ApiError(409, "Lengkapi profil relawan Anda dulu.")
    weights = matching.choose_weights([], bool(rc.vectors))["weights"]
    score = matching.score_payload(rc, v, weights)

    def mine(skill_id: str) -> dict:
        row = v.skills.get(skill_id)
        val = matching.skill_value(v, skill_id)
        ev = v.evidence.get(skill_id) or []
        if val > matching.CLAIMED_PROFICIENCY:
            return {"status": "evidenced", "level": level(val), "evidence": ev[0][0] if ev else None}
        if row is not None and row.claimed:
            return {"status": "claimed", "level": None, "evidence": None}
        learn = skill_id in (v.profile.skills_to_learn or [])
        return {"status": "learning" if learn else "none", "level": None, "evidence": None}

    other_roles = []
    accepted_here = inv is not None and inv.status == "accepted"
    for r in project.roles:
        if r.id == role.id:
            continue
        filled = db.execute(select(Invitation).where(Invitation.role_id == r.id, Invitation.status == "accepted")).scalar_one_or_none()
        other_roles.append({
            "name": r.name,
            "filled_by": filled.volunteer.full_name if filled else None,
            "email": filled.volunteer.email if filled and accepted_here else None,
        })
    owner = project.umkm
    practice = [labels.get(s.skill_id, s.skill_id) for s in rc.skills if s.skill_id in (v.profile.skills_to_learn or [])]
    return {
        "role_id": role.id,
        "project_id": project.id,
        "project_status": project.status,
        **matching.project_card(db, project, role, labels),
        "about": project.about,
        "tasks": [{"code": t.code, "text": t.text} for t in role.responsibilities],
        "skills": [
            {"label": labels.get(s.skill_id, s.skill_id), "priority": s.priority, "mine": mine(s.skill_id)}
            for s in rc.skills
        ],
        "context": {
            "org_scale": opt.label(opt.ORG_SCALES, (project.context or {}).get("org_scale")) if (project.context or {}).get("org_scale") not in (None, "unknown") else None,
            "end_user": opt.label(opt.END_USERS, (project.context or {}).get("end_user")) if (project.context or {}).get("end_user") not in (None, "unknown") else None,
            "constraints": [opt.label(opt.CONSTRAINTS, c) for c in (project.context or {}).get("constraints") or []],
        },
        "gain": {
            "practice": practice,
            "all_skills": [labels.get(s.skill_id, s.skill_id) for s in rc.skills],
            "impact": (project.opportunity or {}).get("impact"),
            "outputs": (project.opportunity or {}).get("outputs") or [],
        },
        "score": score,
        "goal_text": score["goal_text"],
        "other_roles": other_roles,
        "role_filled": bool(matching.role_filled_by(db, role.id)) and not accepted_here,
        "invitation": {**matching.invitation_brief(inv), "message": inv.message} if inv else None,
        "interested": bool(
            db.scalar(select(func.count()).where(MatchEvent.role_id == role.id, MatchEvent.volunteer_id == user.id, MatchEvent.event == "interested"))
        ),
        "owner": {"name": owner.full_name, "email": owner.email} if accepted_here else None,
        "decline_reasons": opt.DECLINE_REASONS,
    }


@router.post("/opportunities/{role_id}/interest")
def interest(role_id: int, user: VolunteerUser, db: DB, tasks: BackgroundTasks):
    """"Saya tertarik": a signal to the owner; inviting stays their decision."""
    project, role, inv = _role_for_volunteer(db, user, role_id)
    vp = _profile(db, user)
    if not (vp and vp.completed_at):
        raise ApiError(409, "Lengkapi profil relawan Anda dulu.")
    if project.status != "published" or matching.role_filled_by(db, role.id):
        raise ApiError(409, "Peran ini sudah tidak mencari relawan.")
    exists = db.scalar(select(func.count()).where(MatchEvent.role_id == role.id, MatchEvent.volunteer_id == user.id, MatchEvent.event == "interested"))
    if not exists:
        db.add(MatchEvent(project_id=project.id, role_id=role.id, volunteer_id=user.id, actor_id=user.id, event="interested"))
        db.commit()
        owner = project.umkm
        tasks.add_task(notify.interest_received, owner.email, owner.full_name, user.full_name, role.name, project.id, role.id)
    return {"interested": True}


# ---------------------------------------------------------------- invitations


def _invitation_row(db: Session, i: Invitation) -> dict:
    return {
        **matching.invitation_brief(i),
        "role_id": i.role_id,
        "role_name": i.role.name,
        "business": matching.business_name(db, i.project.umkm_id),
        "title": i.project.title,
        "message": i.message,
        "responded_at": i.responded_at,
    }


@router.get("/invitations")
def invitations(user: VolunteerUser, db: DB):
    matching.expire_invitations(db)
    rows = db.execute(select(Invitation).where(Invitation.volunteer_id == user.id).order_by(Invitation.created_at.desc())).scalars().all()
    groups: dict[str, list[dict]] = {"waiting": [], "answered": [], "closed": []}
    for i in rows:
        key = "waiting" if i.status == "sent" else "answered" if i.status in ("accepted", "declined") else "closed"
        groups[key].append(_invitation_row(db, i))
    return groups


def _my_invitation(db: Session, user: User, invitation_id: int) -> Invitation:
    matching.expire_invitations(db)
    inv = db.get(Invitation, invitation_id)
    if inv is None or inv.volunteer_id != user.id:
        raise ApiError(404, "Undangan tidak ditemukan.")
    if inv.status == "expired":
        raise ApiError(409, "Undangan ini sudah kedaluwarsa.")
    if inv.status == "withdrawn":
        raise ApiError(409, "Undangan ini sudah ditutup karena perannya sudah terisi.")
    if inv.status != "sent":
        raise ApiError(409, "Undangan ini sudah Anda jawab.")
    return inv


@router.post("/invitations/{invitation_id}/accept")
def accept(invitation_id: int, body: AcceptIn, user: VolunteerUser, db: DB, tasks: BackgroundTasks):
    inv = _my_invitation(db, user, invitation_id)
    if inv.project.status != "published":
        raise ApiError(409, "Permintaan ini sudah ditutup oleh pemilik usaha.")
    if matching.role_filled_by(db, inv.role_id):
        inv.status = "withdrawn"
        db.commit()
        raise ApiError(409, "Peran ini baru saja diisi relawan lain.")
    inv.status, inv.response_note, inv.responded_at = "accepted", body.note, datetime.now(UTC)
    matching.withdraw_others(db, inv)
    db.add(MatchEvent(project_id=inv.project_id, role_id=inv.role_id, volunteer_id=user.id, actor_id=user.id, event="accepted"))
    db.commit()
    owner = inv.project.umkm
    tasks.add_task(notify.invitation_accepted, owner.email, owner.full_name, user.full_name, user.email, inv.role.name, body.note, inv.project_id)
    return _invitation_row(db, inv)


@router.post("/invitations/{invitation_id}/decline")
def decline(invitation_id: int, body: DeclineIn, user: VolunteerUser, db: DB, tasks: BackgroundTasks):
    inv = _my_invitation(db, user, invitation_id)
    if body.pause_until and not (date.today() <= body.pause_until <= date.today() + timedelta(days=MAX_PAUSE_DAYS)):
        raise ApiError(422, f"Jeda undangan maksimal {MAX_PAUSE_DAYS} hari dari hari ini.", "pause_until")
    inv.status, inv.decline_reason, inv.response_note, inv.responded_at = "declined", body.reason, body.note, datetime.now(UTC)
    db.add(MatchEvent(project_id=inv.project_id, role_id=inv.role_id, volunteer_id=user.id, actor_id=user.id, event="declined", reason=body.reason))
    if body.pause_until:
        vp = _profile(db, user)
        if vp:
            vp.invites_paused_until = body.pause_until
    db.commit()
    owner = inv.project.umkm
    tasks.add_task(notify.invitation_declined, owner.email, owner.full_name, user.full_name, inv.role.name, body.reason, inv.project_id, inv.role_id)
    return _invitation_row(db, inv)


@router.put("/invites-pause")
def pause_invites(body: PauseIn, user: VolunteerUser, db: DB):
    """Pause (until a date) or resume ("Aktifkan lagi") being recommended to UMKM."""
    vp = _profile(db, user)
    if vp is None:
        raise ApiError(409, "Lengkapi profil relawan Anda dulu.")
    if body.until and not (date.today() <= body.until <= date.today() + timedelta(days=MAX_PAUSE_DAYS)):
        raise ApiError(422, f"Jeda undangan maksimal {MAX_PAUSE_DAYS} hari dari hari ini.", "until")
    vp.invites_paused_until = body.until
    db.commit()
    return {"paused_until": body.until}
