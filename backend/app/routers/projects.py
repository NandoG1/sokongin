"""UMKM help requests and matching (prototype r1–r5, u-proj, u-rec, u-vol, u-invites).
The pipeline lives in app/derivation.py (U1–U4) and app/matching.py (D, F, G)."""

from datetime import UTC, datetime, timedelta
from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app import derivation, matching, notify
from app import options as opt
from app.config import get_settings
from app.deps import DB, ApiError, UmkmUser
from app.models import (
    Invitation,
    MatchEvent,
    Project,
    ProjectRole,
    ProjectSkill,
    Skill,
    User,
    VerificationStatus,
    VolunteerProfile,
)
from app.routers.volunteer_ai import profile_data
from app.schemas import AnswersIn, HideIn, InviteIn, ProjectIn, ReviewIn
from app.state import current_submission

router = APIRouter(prefix="/api/umkm/projects", tags=["umkm-projects"])

MAX_REQUESTS_PER_DAY = 10


def _verified(user: UmkmUser, db: DB) -> User:
    sub = current_submission(db, user.id)
    if sub is None or sub.status != VerificationStatus.approved:
        raise ApiError(403, "Fitur ini terbuka setelah akun Anda terverifikasi.")
    return user


VerifiedUmkm = Annotated[User, Depends(_verified)]


def _get(db: Session, user: User, project_id: int) -> Project:
    p = db.get(Project, project_id)
    if p is None or p.umkm_id != user.id:
        raise ApiError(404, "Permintaan tidak ditemukan.")
    derivation.check_stale(db, p)
    return p


def _role(p: Project, role_id: int) -> ProjectRole:
    role = next((r for r in p.roles if r.id == role_id), None)
    if role is None:
        raise ApiError(404, "Peran tidak ditemukan di permintaan ini.")
    return role


def _context_out(ctx: dict) -> dict:
    known = lambda v: v if v and v != "unknown" else None  # noqa: E731
    return {
        "domain": opt.label(opt.SECTORS, known(ctx.get("domain"))),
        "org_scale": opt.label(opt.ORG_SCALES, known(ctx.get("org_scale"))),
        "end_user": opt.label(opt.END_USERS, known(ctx.get("end_user"))),
        "constraints": [opt.label(opt.CONSTRAINTS, c) for c in ctx.get("constraints") or []],
    }


def project_out(db: Session, p: Project) -> dict:
    labels = matching.skill_labels(db)
    invitations = list(db.execute(select(Invitation).where(Invitation.project_id == p.id)).scalars())
    accepted = {i.role_id: i for i in invitations if i.status == "accepted"}
    roles = []
    for r in p.roles:
        inv = accepted.get(r.id)
        roles.append({
            "id": r.id,
            "name": r.name,
            "hours_per_week": r.hours_per_week,
            "skills": [
                {"skill_id": s.skill_id, "label": labels.get(s.skill_id, s.skill_id), "priority": s.priority}
                for s in p.skills if s.role_id == r.id and s.agreed
            ],
            "responsibilities": [{"code": t.code, "text": t.text, "need_refs": t.need_refs} for t in r.responsibilities],
            "filled_by": {"volunteer_id": inv.volunteer_id, "name": inv.volunteer.full_name, "email": inv.volunteer.email} if inv else None,
            "invites_pending": sum(1 for i in invitations if i.role_id == r.id and i.status == "sent"),
        })
    practice = list(dict.fromkeys(labels.get(s.skill_id, s.skill_id) for s in p.skills if s.agreed))
    return {
        "id": p.id,
        "title": p.title,
        "status": p.status,
        "stage": p.stage,
        "stages": derivation.STAGES,
        "error": p.error,
        "about": p.about,
        "needs_text": p.needs_text,
        "project_type": p.project_type,
        "team_size": p.team_size,
        "work_mode": p.work_mode,
        "start_pref": p.start_pref,
        "duration": p.duration,
        "questions": p.questions or [],
        "answers": p.answers or {},
        "needs": [{"code": n.code, "text": n.text, "origin": n.origin, "source": n.source} for n in p.needs],
        "skills": [
            {
                "skill_id": s.skill_id, "label": labels.get(s.skill_id, s.skill_id), "priority": s.priority,
                "ai_priority": s.ai_priority, "need_refs": s.need_refs, "reason": s.reason, "want": s.want,
                "can": s.can, "agreed": s.agreed, "source": s.source, "role_id": s.role_id,
            }
            for s in p.skills
        ],
        "roles": roles,
        "context": _context_out(p.context or {}),
        "opportunity": {**(p.opportunity or {}), "practice": practice},
        "flags": p.flags or [],
        "invitation_counts": {k: sum(1 for i in invitations if i.status == k) for k in ("sent", "accepted", "declined", "expired")},
        "created_at": p.created_at,
        "published_at": p.published_at,
        "closed_at": p.closed_at,
    }


# ---------------------------------------------------------------- list / create (r1)


@router.get("")
def list_projects(user: UmkmUser, db: DB):
    """Also used by the dashboard: open requests plus the latest answers to act on."""
    matching.expire_invitations(db)
    projects = db.execute(select(Project).where(Project.umkm_id == user.id).order_by(Project.created_at.desc())).scalars().all()
    for p in projects:
        derivation.check_stale(db, p)
    items = []
    for p in projects:
        out = project_out(db, p)
        items.append({k: out[k] for k in ("id", "title", "status", "project_type", "team_size", "duration", "created_at", "published_at", "roles", "invitation_counts")})
    actions = []
    for inv in db.execute(
        select(Invitation)
        .join(Project, Project.id == Invitation.project_id)
        .where(Project.umkm_id == user.id, Invitation.status.in_(["accepted", "declined"]), Project.status == "published")
        .order_by(Invitation.responded_at.desc().nulls_last())
        .limit(5)
    ).scalars():
        actions.append({
            "project_id": inv.project_id, "role_id": inv.role_id, "role_name": inv.role.name, "status": inv.status,
            "volunteer_name": inv.volunteer.full_name, "decline_reason": inv.decline_reason, "responded_at": inv.responded_at,
        })
    return {"items": items, "actions": actions}


@router.post("", status_code=201)
def create_project(body: ProjectIn, user: VerifiedUmkm, db: DB, tasks: BackgroundTasks):
    if not get_settings().ai_enabled:
        raise ApiError(503, "Fitur ini butuh AI, tapi GEMINI_API_KEY belum diisi di server.")
    recent = db.scalar(
        select(func.count()).where(Project.umkm_id == user.id, Project.created_at > datetime.now(UTC) - timedelta(days=1))
    ) or 0
    if recent >= MAX_REQUESTS_PER_DAY:
        raise ApiError(429, "Terlalu banyak permintaan hari ini. Coba lagi besok.")
    p = Project(
        umkm_id=user.id, about=body.about, needs_text=body.needs, project_type=body.project_type, team_size=body.team_size,
        work_mode=body.work_mode, start_pref=body.start_pref, duration=body.duration, status="analyzing", stage=0,
    )
    db.add(p)
    db.commit()
    tasks.add_task(derivation.run_decompose, p.id)
    return project_out(db, p)


@router.get("/{project_id}")
def get_project(project_id: int, user: UmkmUser, db: DB):
    return project_out(db, _get(db, user, project_id))


# ---------------------------------------------------------------- questions (r2), retry


@router.post("/{project_id}/answers")
def answer_questions(project_id: int, body: AnswersIn, user: VerifiedUmkm, db: DB, tasks: BackgroundTasks):
    p = _get(db, user, project_id)
    if p.status != "questions":
        raise ApiError(409, "Pertanyaan untuk permintaan ini sudah dijawab.")
    answers = {}
    for q in p.questions or []:
        value = body.answers.get(q["id"])
        if value not in {o["value"] for o in q["options"]}:
            raise ApiError(422, "Pilih satu jawaban untuk setiap pertanyaan.", f"answers.{q['id']}")
        answers[q["id"]] = value
    p.answers, p.status, p.stage = answers, "deriving", 3
    db.commit()
    tasks.add_task(derivation.run_derive, p.id)
    return project_out(db, p)


@router.post("/{project_id}/retry")
def retry(project_id: int, user: VerifiedUmkm, db: DB, tasks: BackgroundTasks):
    p = _get(db, user, project_id)
    if p.status != "failed":
        raise ApiError(409, "Permintaan ini tidak sedang gagal.")
    decompose = p.stage <= 2 or not p.needs
    p.status, p.error = ("analyzing" if decompose else "deriving"), None
    db.commit()
    tasks.add_task(derivation.run_decompose if decompose else derivation.run_derive, p.id)
    return project_out(db, p)


# ---------------------------------------------------------------- review (r3, r4) and publish (r5)


@router.put("/{project_id}/review")
def save_review(project_id: int, body: ReviewIn, user: VerifiedUmkm, db: DB):
    """U5: the owner agrees / unticks skills, changes priority, adds a skill, edits roles."""
    p = _get(db, user, project_id)
    if p.status != "review":
        raise ApiError(409, "Permintaan ini sudah dipublikasikan dan tidak bisa diubah lagi.")
    by_id = {s.skill_id: s for s in p.skills}
    for e in body.skills:
        s = by_id.get(e.skill_id)
        if s is None:
            raise ApiError(422, "Ada keahlian yang tidak ada di permintaan ini.")
        s.agreed, s.priority = e.agreed, e.priority
    role_ids = {r.id for r in p.roles}
    for a in body.added:
        if a.skill_id in by_id:
            by_id[a.skill_id].agreed, by_id[a.skill_id].priority, by_id[a.skill_id].role_id = True, a.priority, a.role_id
            continue
        if db.get(Skill, a.skill_id) is None or a.role_id not in role_ids:
            raise ApiError(422, "Keahlian atau peran tidak dikenal.")
        s = ProjectSkill(
            project_id=p.id, role_id=a.role_id, skill_id=a.skill_id, priority=a.priority, ai_priority=None, need_refs=[],
            agreed=True, source="owner", position=len(p.skills),
        )
        db.add(s)
        p.skills.append(s)
        by_id[a.skill_id] = s
    for e in body.roles:
        role = _role(p, e.id)
        role.name, role.hours_per_week = e.name, e.hours_per_week
    db.commit()
    db.refresh(p)
    return project_out(db, p)


@router.post("/{project_id}/publish")
def publish(project_id: int, user: VerifiedUmkm, db: DB):
    p = _get(db, user, project_id)
    if p.status != "review":
        raise ApiError(409, "Permintaan ini belum siap atau sudah dipublikasikan.")
    agreed = [s for s in p.skills if s.agreed]
    if not any(s.priority == "must_have" for s in agreed):
        raise ApiError(422, "Tandai minimal satu keahlian sebagai Wajib supaya relawan yang dicari jelas.")
    for r in p.roles:
        if not any(s.role_id == r.id for s in agreed):
            raise ApiError(422, f"Peran \"{r.name}\" belum punya keahlian. Setujui atau tambahkan minimal satu keahlian.")
    derivation.embed_role_tasks(db, p)
    # §4.7 derivation-quality metric: how many AI-derived skills the owner left unchanged.
    ai = [s for s in p.skills if s.source == "ai"]
    p.raw = {
        **(p.raw or {}),
        "u5": {
            "ai_skills": len(ai),
            "unchanged": sum(1 for s in ai if s.agreed and s.priority == s.ai_priority),
            "unticked": sum(1 for s in ai if not s.agreed),
            "priority_changed": sum(1 for s in ai if s.agreed and s.priority != s.ai_priority),
            "added": sum(1 for s in p.skills if s.source == "owner"),
        },
    }
    p.status, p.published_at = "published", datetime.now(UTC)
    db.commit()
    return project_out(db, p)


@router.post("/{project_id}/close")
def close(project_id: int, user: VerifiedUmkm, db: DB):
    p = _get(db, user, project_id)
    if p.status != "published":
        raise ApiError(409, "Hanya permintaan yang sudah dipublikasikan yang bisa ditutup.")
    p.status, p.closed_at = "closed", datetime.now(UTC)
    for inv in db.execute(select(Invitation).where(Invitation.project_id == p.id, Invitation.status == "sent")).scalars():
        inv.status = "withdrawn"
    db.commit()
    return project_out(db, p)


# ---------------------------------------------------------------- recommendations (u-rec)


def _published(db: Session, user: User, project_id: int) -> Project:
    p = _get(db, user, project_id)
    if p.status not in ("published", "closed"):
        raise ApiError(409, "Rekomendasi muncul setelah permintaan dipublikasikan.")
    return p


@router.get("/{project_id}/recommendations")
def recommendations(project_id: int, user: VerifiedUmkm, db: DB, role_id: int | None = None):
    matching.expire_invitations(db)
    p = _published(db, user, project_id)
    role = _role(p, role_id) if role_id else (next((r for r in p.roles if not matching.role_filled_by(db, r.id)), None) or p.roles[0])
    labels = matching.skill_labels(db)
    rec = matching.recommend(db, p, role, labels)
    has_invites = db.scalar(select(func.count()).where(Invitation.project_id == p.id)) or 0
    team = matching.team_suggestion(db, p, labels) if not has_invites and p.status == "published" else None
    return {
        "project": project_out(db, p),
        "role_id": role.id,
        **rec,
        "team": team,
        "hide_reasons": opt.HIDE_REASONS,
    }


@router.get("/{project_id}/volunteers/{volunteer_id}")
def volunteer_profile(project_id: int, volunteer_id: int, user: VerifiedUmkm, db: DB, role_id: int | None = None):
    """u-vol: a volunteer as the owner sees them. Only volunteers with a finished profile; the
    email is shown only after they accepted an invitation to this request."""
    p = _published(db, user, project_id)
    role = _role(p, role_id) if role_id else p.roles[0]
    vp = db.get(VolunteerProfile, volunteer_id)
    vol = db.get(User, volunteer_id)
    if vp is None or vol is None or vp.completed_at is None:
        raise ApiError(404, "Relawan tidak ditemukan.")
    invitation = db.execute(select(Invitation).where(Invitation.role_id == role.id, Invitation.volunteer_id == volunteer_id)).scalar_one_or_none()
    accepted = db.scalar(
        select(func.count()).where(Invitation.project_id == p.id, Invitation.volunteer_id == volunteer_id, Invitation.status == "accepted")
    )
    labels = matching.skill_labels(db)
    data = profile_data(db, volunteer_id)
    return {
        "volunteer_id": volunteer_id,
        "name": vol.full_name,
        "email": vol.email if accepted else None,
        "city": vp.city,
        "work_mode": vp.work_mode,
        "hours_per_week": vp.hours_per_week,
        "languages": [opt.label(opt.LANGUAGES, x) for x in vp.languages or []],
        "skills": [s for s in data["skills"] if s["user_confirmed"] is not False or s["claimed"]],
        "items": data["items"],
        "goals": {
            "target_role": opt.label(opt.TARGET_ROLES, vp.target_role) if vp.target_role else None,
            "skills_to_learn": [labels.get(x, x) for x in vp.skills_to_learn or []],
            "domains": [opt.label(opt.SECTORS, x) for x in vp.domains_of_interest or []],
        },
        "role": {"id": role.id, "name": role.name},
        "score": matching.score_volunteer(db, p, role, volunteer_id, labels),
        "invitation": matching.invitation_brief(invitation),
        "role_filled": bool(matching.role_filled_by(db, role.id)),
        "project_status": p.status,
    }


@router.post("/{project_id}/hide")
def hide_candidate(project_id: int, body: HideIn, user: VerifiedUmkm, db: DB):
    """"Tidak cocok": hidden from this role's list; the reason is kept as feedback."""
    p = _published(db, user, project_id)
    role = _role(p, body.role_id)
    exists = db.scalar(
        select(func.count()).where(MatchEvent.role_id == role.id, MatchEvent.volunteer_id == body.volunteer_id, MatchEvent.event == "hidden")
    )
    if not exists:
        db.add(MatchEvent(project_id=p.id, role_id=role.id, volunteer_id=body.volunteer_id, actor_id=user.id, event="hidden", reason=body.reason))
        db.commit()
    return {"hidden": True}


# ---------------------------------------------------------------- invitations (u-invites)


@router.post("/{project_id}/invitations", status_code=201)
def invite(project_id: int, body: InviteIn, user: VerifiedUmkm, db: DB, tasks: BackgroundTasks):
    p = _published(db, user, project_id)
    if p.status != "published":
        raise ApiError(409, "Permintaan ini sudah ditutup.")
    role = _role(p, body.role_id)
    if matching.role_filled_by(db, role.id):
        raise ApiError(409, "Peran ini sudah terisi.")
    vol = db.get(User, body.volunteer_id)
    vp = db.get(VolunteerProfile, body.volunteer_id)
    if vol is None or vp is None or vp.completed_at is None:
        raise ApiError(404, "Relawan tidak ditemukan.")
    labels = matching.skill_labels(db)
    score = matching.score_volunteer(db, p, role, vol.id, labels)
    if score is None or score["filter"] is not None:
        raise ApiError(409, "Relawan ini sedang tidak tersedia untuk peran ini.")
    settings = get_settings()
    inv = Invitation(
        project_id=p.id, role_id=role.id, volunteer_id=vol.id, status="sent", message=body.message,
        scores={k: score[k] for k in ("facets", "suv", "svu", "h")},
        expires_at=datetime.now(UTC) + timedelta(days=settings.invitation_days),
    )
    db.add(inv)
    try:
        db.flush()
    except IntegrityError:
        db.rollback()
        raise ApiError(409, "Relawan ini sudah pernah diundang ke peran ini.")
    db.add(MatchEvent(project_id=p.id, role_id=role.id, volunteer_id=vol.id, actor_id=user.id, event="invited", value=score["h"]))
    db.commit()
    biz = matching.business_name(db, p.umkm_id)
    city = matching.business_city(db, p.umkm_id)
    tasks.add_task(notify.invitation_sent, vol.email, vol.full_name, biz, city, role.name, inv.message, inv.expires_at, role.id)
    return matching.invitation_brief(inv)


@router.get("/{project_id}/invitations")
def list_invitations(project_id: int, user: VerifiedUmkm, db: DB):
    matching.expire_invitations(db)
    p = _get(db, user, project_id)
    rows = db.execute(select(Invitation).where(Invitation.project_id == p.id).order_by(Invitation.created_at.desc())).scalars().all()
    return {
        "project": project_out(db, p),
        "items": [
            {
                **matching.invitation_brief(i),
                "role_id": i.role_id,
                "role_name": i.role.name,
                "volunteer_id": i.volunteer_id,
                "volunteer_name": i.volunteer.full_name,
                "volunteer_email": i.volunteer.email if i.status == "accepted" else None,
                "message": i.message,
                "responded_at": i.responded_at,
            }
            for i in rows
        ],
    }
