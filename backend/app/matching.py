"""Matching (CONTEXT_SOKONGIN.md §6–§8). Every role of a published request is its own query (D6).

Stage D  Hard filter: finished profile, verified email, invitations not paused, speaks Bahasa
         Indonesia, way of working / city compatible, hours >= 50% of the role's hours (§7.4),
         available in the project window.
Gate     At least half of the role's must-have skills have evidence or a claim. This is a
         change from §7.4 (proficiency-weighted coverage >= 0.5): one fresh "lead" item gives
         proficiency 0.8, so the weighted version would mostly measure recency, not ability.
Stage F  Facet scores in [0, 1] (§6.3): skill coverage, responsibility fit (embeddings, MaxP),
         context fit (structured attributes, MaxP over items), availability -> S_uv as a
         weighted sum; goal fit -> S_vu. H = harmonic mean of S_uv and S_vu (§8.1).
         Weights: subjective 0.40/0.30/0.20/0.10; with >= 10 candidates past the gate they are
         combined 50/50 with EWM on proportion-normalised scores (§8.3–8.5, D17).
Stage E  Hybrid retrieval is skipped: with tens of volunteers every candidate is scored, which
         is what retrieval approximates. Add it when the pool grows.
Stage G  The explanation chain (need -> skill -> evidence item) and gaps come from stored data;
         no LLM re-rank yet.
All numbers marked "Proposed" are uncalibrated (§11).
"""

import math
from dataclasses import dataclass, field
from datetime import UTC, date, datetime, timedelta

from sqlalchemy import and_, or_, select, update
from sqlalchemy.orm import Session

from app import options as opt
from app.analysis import ensure_item_responsibilities
from app.derivation import embed_role_tasks
from app.models import (
    Invitation,
    ItemExtraction,
    ItemResponsibility,
    ItemType,
    MatchEvent,
    Project,
    ProjectRole,
    ProjectSkill,
    Role,
    Skill,
    UmkmProfile,
    User,
    VerificationStatus,
    VerificationSubmission,
    VolunteerItem,
    VolunteerProfile,
    VolunteerSkill,
    VolunteerSkillEvidence,
)

# ------------------------------------------------------------------ parameters (Proposed)

SUBJECTIVE_WEIGHTS = {"skill": 0.40, "responsibility": 0.30, "context": 0.20, "availability": 0.10}
EWM_MIN_CANDIDATES = 10
EWM_ALPHA = 0.5
MUST_WEIGHT = 0.7  # skill coverage = 0.7 * must + 0.3 * nice (§6.3)
CLAIMED_PROFICIENCY = 0.1  # value of a skill the volunteer typed but never showed (§5.5: "open")
GATE_MIN_MUST = 0.5
HOURS_TOLERANCE = 0.5
# Raw Gemini cosine similarity is compressed: on Indonesian task pairs, related ~0.76 and
# unrelated 0.56–0.65 (measured 2026-11-28, gemini-embedding-001, 768 dims). Rescale 0.60 -> 0, 0.80 -> 1.
RESP_FLOOR, RESP_CEIL = 0.60, 0.80
GOAL_WEIGHTS = {"learn": 0.30, "domain": 0.25, "target": 0.20, "motive": 0.25}
SCALE_ORDER = ["micro", "small", "medium", "large"]
START_OFFSET_DAYS = {"within_2_weeks": 14, "next_month": 30, "flexible": 0}
MAX_CANDIDATES = 20


# ------------------------------------------------------------------ data


@dataclass
class RoleCtx:
    project: Project
    role: ProjectRole
    skills: list[ProjectSkill]  # agreed skills of this role
    needs: dict[str, str]  # code -> text
    vectors: list[list[float]]
    umkm_city: str | None
    team_roles: int
    skill_labels: dict[str, str]

    @property
    def must(self) -> list[ProjectSkill]:
        return [s for s in self.skills if s.priority == "must_have"]

    @property
    def nice(self) -> list[ProjectSkill]:
        return [s for s in self.skills if s.priority != "must_have"]


@dataclass
class VolData:
    user: User
    profile: VolunteerProfile
    skills: dict[str, VolunteerSkill] = field(default_factory=dict)
    evidence: dict[str, list[tuple[str, int | None]]] = field(default_factory=dict)
    contexts: list[dict] = field(default_factory=list)
    vectors: list[list[float]] = field(default_factory=list)


def skill_labels(db: Session) -> dict[str, str]:
    return dict(db.execute(select(Skill.id, Skill.label)).all())


def role_ctx(db: Session, project: Project, role: ProjectRole, labels: dict[str, str] | None = None) -> RoleCtx:
    if any(t.embedding is None for t in role.responsibilities):
        embed_role_tasks(db, project, attempts=1)
    profile = db.get(UmkmProfile, project.umkm_id)
    return RoleCtx(
        project=project,
        role=role,
        skills=[s for s in project.skills if s.role_id == role.id and s.agreed],
        needs={n.code: n.text for n in project.needs},
        vectors=[list(t.embedding) for t in role.responsibilities if t.embedding is not None],
        umkm_city=profile.city if profile else None,
        team_roles=len(project.roles),
        skill_labels=labels or skill_labels(db),
    )


def load_volunteers(db: Session, ids: list[int]) -> dict[int, VolData]:
    if not ids:
        return {}
    out = {
        u.id: VolData(user=u, profile=vp)
        for u, vp in db.execute(select(User, VolunteerProfile).join(VolunteerProfile, VolunteerProfile.user_id == User.id).where(User.id.in_(ids)))
    }
    for row in db.execute(select(VolunteerSkill).where(VolunteerSkill.volunteer_id.in_(ids))).scalars():
        out[row.volunteer_id].skills[row.skill_id] = row
    seen: set[tuple[int, str, int]] = set()
    for vid, sid, item_id, title, year in db.execute(
        select(VolunteerSkillEvidence.volunteer_id, VolunteerSkillEvidence.skill_id, VolunteerItem.id, VolunteerItem.title, VolunteerItem.year)
        .join(VolunteerItem, VolunteerItem.id == VolunteerSkillEvidence.item_id)
        .where(VolunteerSkillEvidence.volunteer_id.in_(ids))
        .order_by(VolunteerItem.year.desc().nulls_last())
    ):
        if (vid, sid, item_id) not in seen:
            seen.add((vid, sid, item_id))
            out[vid].evidence.setdefault(sid, []).append((title, year))
    for vid, ctx in db.execute(
        select(VolunteerItem.volunteer_id, ItemExtraction.context)
        .join(ItemExtraction, ItemExtraction.item_id == VolunteerItem.id)
        .where(VolunteerItem.volunteer_id.in_(ids), VolunteerItem.type != ItemType.certificate)
    ):
        out[vid].contexts.append(ctx or {})
    for vid, emb in db.execute(
        select(ItemResponsibility.volunteer_id, ItemResponsibility.embedding).where(
            ItemResponsibility.volunteer_id.in_(ids), ItemResponsibility.embedding.is_not(None)
        )
    ):
        out[vid].vectors.append(list(emb))
    return out


# ------------------------------------------------------------------ Stage D


def project_window(project: Project, today: date | None = None) -> tuple[date, date]:
    today = today or date.today()
    start = today + timedelta(days=START_OFFSET_DAYS.get(project.start_pref, 0))
    return start, start + timedelta(weeks=opt.DURATION_WEEKS.get(project.duration, 4))


def _same_city(a: str | None, b: str | None) -> bool:
    return bool(a and b and a.strip().lower() == b.strip().lower())


def mode_ok(project_mode: str, volunteer_mode: str | None, same_city: bool) -> bool:
    if project_mode == "onsite":
        return same_city and volunteer_mode in ("onsite", "hybrid")
    if volunteer_mode == "onsite":  # volunteer only works face to face
        return same_city
    return True


def hard_filter(rc: RoleCtx, vp: VolunteerProfile, today: date | None = None) -> str | None:
    """None when the volunteer passes Stage D, otherwise the reason (for counts)."""
    today = today or date.today()
    start, _ = project_window(rc.project, today)
    if vp.invites_paused_until and vp.invites_paused_until >= today:
        return "paused"
    if "id" not in (vp.languages or []):
        return "language"
    if not mode_ok(rc.project.work_mode, vp.work_mode, _same_city(rc.umkm_city, vp.city)):
        return "mode"
    if (vp.hours_per_week or 0) < HOURS_TOLERANCE * rc.role.hours_per_week:
        return "hours"
    if vp.available_until and vp.available_until < start:
        return "period"
    if vp.available_from and vp.available_from > start + timedelta(days=30):
        return "period"
    return None


def active_volunteer_ids(db: Session) -> list[int]:
    return list(
        db.execute(
            select(User.id)
            .join(VolunteerProfile, VolunteerProfile.user_id == User.id)
            .where(User.role == Role.volunteer, User.email_verified_at.is_not(None), VolunteerProfile.completed_at.is_not(None))
        ).scalars()
    )


# ------------------------------------------------------------------ Stage F facets


def skill_value(v: VolData, skill_id: str) -> float:
    row = v.skills.get(skill_id)
    if row is None:
        return 0.0
    if row.status == "evidenced" and row.user_confirmed is not False and row.proficiency:
        return float(row.proficiency)
    return CLAIMED_PROFICIENCY if row.claimed else 0.0


def _mean(xs: list[float]) -> float:
    return sum(xs) / len(xs) if xs else 0.0


def skill_coverage(rc: RoleCtx, v: VolData) -> tuple[float, bool]:
    must = [skill_value(v, s.skill_id) for s in rc.must]
    nice = [skill_value(v, s.skill_id) for s in rc.nice]
    if must and nice:
        score = MUST_WEIGHT * _mean(must) + (1 - MUST_WEIGHT) * _mean(nice)
    else:
        score = _mean(must or nice)
    gate = (sum(1 for x in must if x > 0) / len(must) >= GATE_MIN_MUST) if must else True
    return score, gate


def _dot(a: list[float], b: list[float]) -> float:
    return sum(x * y for x, y in zip(a, b))


def responsibility_fit(rc: RoleCtx, v: VolData) -> float | None:
    """Mean over role tasks of the best-matching volunteer task (MaxP), rescaled."""
    if not rc.vectors:
        return None
    if not v.vectors:
        return 0.0
    best = [max(_dot(r, e) for e in v.vectors) for r in rc.vectors]
    return _mean([min(1.0, max(0.0, (b - RESP_FLOOR) / (RESP_CEIL - RESP_FLOOR))) for b in best])


def _known(x: object) -> bool:
    return bool(x) and x != "unknown"


def context_item_score(pc: dict, ic: dict) -> float | None:
    parts = []
    if _known(pc.get("domain")) and _known(ic.get("domain")):
        parts.append(1.0 if pc["domain"] == ic["domain"] else 0.0)
    if pc.get("org_scale") in SCALE_ORDER and ic.get("org_scale") in SCALE_ORDER:
        gap = abs(SCALE_ORDER.index(pc["org_scale"]) - SCALE_ORDER.index(ic["org_scale"]))
        parts.append(1.0 if gap == 0 else 0.5 if gap == 1 else 0.0)
    if _known(pc.get("end_user")) and _known(ic.get("end_user")):
        parts.append(1.0 if pc["end_user"] == ic["end_user"] else 0.0)
    if pc.get("constraints"):
        parts.append(len(set(pc["constraints"]) & set(ic.get("constraints") or [])) / len(pc["constraints"]))
    return _mean(parts) if parts else None


def context_fit(rc: RoleCtx, v: VolData) -> float:
    scores = [s for s in (context_item_score(rc.project.context or {}, c) for c in v.contexts) if s is not None]
    return max(scores) if scores else 0.0


def availability_fit(rc: RoleCtx, v: VolData) -> float:
    return min(1.0, (v.profile.hours_per_week or 0) / max(1, rc.role.hours_per_week))


def goal_fit(rc: RoleCtx, v: VolData) -> tuple[float, dict]:
    """S_vu (§6.3): what the volunteer wants vs what this role offers. Proposed weights."""
    vp = v.profile
    role_ids = {s.skill_id for s in rc.skills}
    must_ids = {s.skill_id for s in rc.must}
    comps: dict[str, float] = {}
    learn = set(vp.skills_to_learn or [])
    if learn:
        comps["learn"] = min(1.0, len(learn & role_ids) / min(2, len(learn)))
    domain = (rc.project.context or {}).get("domain")
    if vp.domains_of_interest and _known(domain):
        comps["domain"] = 1.0 if domain in vp.domains_of_interest else 0.0
    target = opt.TARGET_ROLE_SKILLS.get(vp.target_role or "")
    if target:
        comps["target"] = 1.0 if target & must_ids else 0.5 if target & role_ids else 0.0
    ratings = {m: getattr(vp, f"motive_{m}") for m in ("values", "understanding", "career", "social")}
    if all(ratings.values()):
        offers = {
            "values": 1.0,  # every request helps a real small business
            "understanding": comps.get("learn", 0.5),
            "career": comps.get("target", 0.5),
            "social": 1.0 if rc.team_roles > 1 else 0.3,
        }
        comps["motive"] = sum(ratings[m] * offers[m] for m in offers) / sum(ratings.values())
    if not comps:
        return 0.5, comps
    w = sum(GOAL_WEIGHTS[k] for k in comps)
    return sum(GOAL_WEIGHTS[k] * c for k, c in comps.items()) / w, comps


def harmonic(a: float, b: float) -> float:
    return 2 * a * b / (a + b) if a + b > 0 else 0.0


# ------------------------------------------------------------------ weights (§8.3–8.5)


def ewm_weights(rows: list[dict[str, float]], keys: list[str]) -> dict[str, float] | None:
    """Entropy Weight Method with proportion normalisation. None if no column varies."""
    m = len(rows)
    d = {}
    for k in keys:
        col = [r[k] for r in rows]
        total = sum(col)
        if total <= 0:
            d[k] = 0.0
            continue
        e = -sum((x / total) * math.log(x / total) for x in col if x > 0) / math.log(m)
        d[k] = max(0.0, 1 - e)
    s = sum(d.values())
    return {k: d[k] / s for k in keys} if s > 0 else None


def choose_weights(facet_rows: list[dict[str, float]], has_resp: bool) -> dict:
    keys = [k for k in SUBJECTIVE_WEIGHTS if has_resp or k != "responsibility"]
    total = sum(SUBJECTIVE_WEIGHTS[k] for k in keys)
    subjective = {k: SUBJECTIVE_WEIGHTS[k] / total for k in keys}
    if len(facet_rows) >= EWM_MIN_CANDIDATES:
        ewm = ewm_weights(facet_rows, keys)
        if ewm:
            return {"method": "subjective+ewm", "weights": {k: EWM_ALPHA * subjective[k] + (1 - EWM_ALPHA) * ewm[k] for k in keys}}
    return {"method": "subjective", "weights": subjective}


# ------------------------------------------------------------------ explanation (Stage G without LLM)


def _tag(suv: float, svu: float, h: float) -> str:
    if h >= 0.75 and suv >= 0.7 and svu >= 0.7:
        return "Sangat cocok dua arah"
    if suv >= 0.6 and svu < 0.45:
        return "Mampu, minat rendah"
    if svu >= 0.7 and suv < 0.6:
        return "Semangat, masih berkembang"
    if h >= 0.6:
        return "Cocok"
    return "Cocok sebagian"


def explain(rc: RoleCtx, v: VolData) -> dict:
    labels = rc.skill_labels
    pool = rc.must or rc.skills
    best = max(pool, key=lambda s: skill_value(v, s.skill_id), default=None)
    chain = None
    if best is not None and skill_value(v, best.skill_id) > 0:
        need = best.need_refs[0] if best.need_refs else None
        chain = [f"{need} {rc.needs.get(need, '')}".strip() if need else "Keahlian tambahan dari Anda", labels.get(best.skill_id, best.skill_id).lower()]
        ev = v.evidence.get(best.skill_id) if skill_value(v, best.skill_id) > CLAIMED_PROFICIENCY else None
        chain += [f"{t} ({y})" if y else t for t, y in (ev or [])[:2]] or ["Hanya diklaim, belum ada bukti"]

    learn = set(v.profile.skills_to_learn or [])
    gaps = []
    for s in rc.must:
        if skill_value(v, s.skill_id) == 0:
            label = labels.get(s.skill_id, s.skill_id)
            gaps.append(f"{label} ada di daftar belajarnya" if s.skill_id in learn else f"{label}: belum ada bukti")
    for s in rc.skills:
        val = skill_value(v, s.skill_id)
        if CLAIMED_PROFICIENCY < val < 0.4:
            gaps.append(f"{labels.get(s.skill_id, s.skill_id)}: buktinya masih sedikit")
            break
    hours = v.profile.hours_per_week or 0
    if hours < rc.role.hours_per_week:
        gaps.append(f"Punya {hours} dari {rc.role.hours_per_week} jam/minggu yang dibutuhkan")

    vp = v.profile
    goal_bits = []
    if vp.target_role and vp.target_role != "undecided":
        goal_bits.append(f"Ingin berkembang sebagai {opt.label(opt.TARGET_ROLES, vp.target_role)}")
    if vp.skills_to_learn:
        goal_bits.append("ingin belajar " + ", ".join(labels.get(x, x).lower() for x in vp.skills_to_learn[:3]))
    if vp.domains_of_interest:
        goal_bits.append("tertarik membantu " + ", ".join((opt.label(opt.SECTORS, x) or x).lower() for x in vp.domains_of_interest[:2]))
    return {
        "chain": chain,
        "gap": "; ".join(gaps[:2]) or "Tidak ada untuk peran ini",
        "goal_text": ("; ".join(goal_bits) + ".") if goal_bits else "Belum menuliskan tujuan.",
    }


def facets(rc: RoleCtx, v: VolData) -> dict:
    skill, gate = skill_coverage(rc, v)
    svu, goal_parts = goal_fit(rc, v)
    return {
        "skill": skill,
        "responsibility": responsibility_fit(rc, v),
        "context": context_fit(rc, v),
        "availability": availability_fit(rc, v),
        "goal": svu,
        "gate": gate,
        "goal_parts": goal_parts,
    }


def combine(f: dict, weights: dict[str, float]) -> dict:
    suv = sum(w * (f[k] or 0.0) for k, w in weights.items())
    h = harmonic(suv, f["goal"])
    return {"suv": round(suv, 4), "svu": round(f["goal"], 4), "h": round(h, 4), "tag": _tag(suv, f["goal"], h)}


def _r(x: float | None) -> float | None:
    return None if x is None else round(x, 4)


def score_payload(rc: RoleCtx, v: VolData, weights: dict[str, float]) -> dict:
    f = facets(rc, v)
    return {
        "facets": {k: _r(f[k]) for k in ("skill", "responsibility", "context", "availability")},
        **combine(f, weights),
        **explain(rc, v),
        "gate": f["gate"],
    }


# ------------------------------------------------------------------ queries


def expire_invitations(db: Session) -> None:
    """Invitations are not answered after INVITATION_DAYS -> expired (lazily, on read)."""
    now = datetime.now(UTC)
    rows = list(db.execute(select(Invitation).where(Invitation.status == "sent", Invitation.expires_at < now)).scalars())
    for inv in rows:
        inv.status = "expired"
        db.add(MatchEvent(project_id=inv.project_id, role_id=inv.role_id, volunteer_id=inv.volunteer_id, event="expired"))
    if rows:
        db.commit()


def role_filled_by(db: Session, role_id: int) -> int | None:
    return db.scalar(select(Invitation.volunteer_id).where(Invitation.role_id == role_id, Invitation.status == "accepted"))


def recommend(db: Session, project: Project, role: ProjectRole, labels: dict[str, str] | None = None) -> dict:
    """Ranked candidates for one role, with counts and the weights used."""
    rc = role_ctx(db, project, role, labels)
    ids = active_volunteer_ids(db)
    hidden = set(db.execute(select(MatchEvent.volunteer_id).where(MatchEvent.role_id == role.id, MatchEvent.event == "hidden")).scalars())
    taken_elsewhere = set(
        db.execute(
            select(Invitation.volunteer_id).where(Invitation.project_id == project.id, Invitation.status == "accepted", Invitation.role_id != role.id)
        ).scalars()
    )
    ids = [i for i in ids if i not in hidden and i not in taken_elsewhere and i != project.umkm_id]
    ensure_item_responsibilities(db, ids, attempts=1)
    vols = load_volunteers(db, ids)

    counts = {"checked": len(vols), "eligible": 0, "gate_passed": 0, "hidden": len(hidden)}
    passed: list[tuple[VolData, dict]] = []
    for v in vols.values():
        if hard_filter(rc, v.profile):
            continue
        counts["eligible"] += 1
        f = facets(rc, v)
        if not f["gate"]:
            continue
        counts["gate_passed"] += 1
        passed.append((v, f))

    has_resp = bool(rc.vectors)
    keys = [k for k in SUBJECTIVE_WEIGHTS if has_resp or k != "responsibility"]
    weights = choose_weights([{k: (f[k] or 0.0) for k in keys} for _, f in passed], has_resp)

    invites = {
        i.volunteer_id: i for i in db.execute(select(Invitation).where(Invitation.role_id == role.id)).scalars()
    }
    interested = set(
        db.execute(select(MatchEvent.volunteer_id).where(MatchEvent.role_id == role.id, MatchEvent.event == "interested")).scalars()
    )
    out = []
    for v, f in passed:
        out.append({
            "volunteer_id": v.user.id,
            "name": v.user.full_name,
            "city": v.profile.city,
            "work_mode": v.profile.work_mode,
            "hours_per_week": v.profile.hours_per_week,
            "facets": {k: _r(f[k]) for k in ("skill", "responsibility", "context", "availability")},
            **combine(f, weights["weights"]),
            **explain(rc, v),
            "interested": v.user.id in interested,
            "invitation": invitation_brief(invites.get(v.user.id)),
        })
    out.sort(key=lambda c: (-c["h"], -c["suv"], c["name"]))
    return {"candidates": out[:MAX_CANDIDATES], "counts": counts, "weights": weights}


def invitation_brief(inv: Invitation | None) -> dict | None:
    if inv is None:
        return None
    return {
        "id": inv.id,
        "status": inv.status,
        "created_at": inv.created_at,
        "expires_at": inv.expires_at,
        "decline_reason": inv.decline_reason,
        "response_note": inv.response_note,
    }


def score_volunteer(db: Session, project: Project, role: ProjectRole, volunteer_id: int, labels: dict[str, str] | None = None) -> dict | None:
    """One (role, volunteer) score with subjective weights, for profile pages and snapshots."""
    rc = role_ctx(db, project, role, labels)
    ensure_item_responsibilities(db, [volunteer_id], attempts=1)
    v = load_volunteers(db, [volunteer_id]).get(volunteer_id)
    if v is None:
        return None
    weights = choose_weights([], bool(rc.vectors))
    payload = score_payload(rc, v, weights["weights"])
    payload["filter"] = hard_filter(rc, v.profile)
    return payload


def team_suggestion(db: Session, project: Project, labels: dict[str, str]) -> dict | None:
    """Greedy: the best candidate per role, one person per role (§4.6 team recommendation)."""
    if len(project.roles) < 2:
        return None
    chosen: dict[int, dict] = {}
    used: set[int] = set()
    for role in project.roles:
        if role_filled_by(db, role.id):
            return None
        rec = recommend(db, project, role, labels)
        pick = next((c for c in rec["candidates"] if c["volunteer_id"] not in used and not c["invitation"]), None)
        if pick is None:
            return None
        used.add(pick["volunteer_id"])
        chosen[role.id] = pick
    vols = load_volunteers(db, list(used))
    agreed = [s for s in project.skills if s.agreed and s.role_id in chosen]
    covered = lambda s: skill_value(vols[chosen[s.role_id]["volunteer_id"]], s.skill_id) > 0  # noqa: E731
    must = [s for s in agreed if s.priority == "must_have"]
    nice = [s for s in agreed if s.priority != "must_have"]
    return {
        "members": [{"role_id": r.id, "role_name": r.name, "volunteer_id": chosen[r.id]["volunteer_id"], "name": chosen[r.id]["name"]} for r in project.roles],
        "must_covered": sum(1 for s in must if covered(s)),
        "must_total": len(must),
        "nice_covered": sum(1 for s in nice if covered(s)),
        "nice_total": len(nice),
    }


def open_roles(db: Session) -> list[tuple[Project, ProjectRole]]:
    """Roles of published requests from verified businesses that nobody has filled yet."""
    approved = select(VerificationSubmission.user_id).where(
        VerificationSubmission.is_current.is_(True), VerificationSubmission.status == VerificationStatus.approved
    )
    projects = db.execute(select(Project).where(Project.status == "published", Project.umkm_id.in_(approved))).scalars().all()
    filled = set(db.execute(select(Invitation.role_id).where(Invitation.status == "accepted")).scalars())
    return [(p, r) for p in projects for r in p.roles if r.id not in filled]


def opportunities_for(db: Session, volunteer_id: int) -> list[dict]:
    """v-explore: open roles ranked for one volunteer (subjective weights)."""
    ensure_item_responsibilities(db, [volunteer_id], attempts=1)
    v = load_volunteers(db, [volunteer_id]).get(volunteer_id)
    if v is None:
        return []
    labels = skill_labels(db)
    invites = {i.role_id: i for i in db.execute(select(Invitation).where(Invitation.volunteer_id == volunteer_id)).scalars()}
    interested = set(
        db.execute(select(MatchEvent.role_id).where(MatchEvent.volunteer_id == volunteer_id, MatchEvent.event == "interested")).scalars()
    )
    learn = set(v.profile.skills_to_learn or [])
    out = []
    for project, role in open_roles(db):
        rc = role_ctx(db, project, role, labels)
        if not rc.skills or hard_filter(rc, v.profile) not in (None, "paused"):
            continue
        weights = choose_weights([], bool(rc.vectors))["weights"]
        f = facets(rc, v)
        scored = combine(f, weights)
        role_skill_ids = [s.skill_id for s in rc.skills]
        best = max(rc.skills, key=lambda s: skill_value(v, s.skill_id))
        ev = v.evidence.get(best.skill_id) or []
        out.append({
            "role_id": role.id,
            "project_id": project.id,
            **project_card(db, project, role, labels),
            "practice": [labels.get(x, x) for x in role_skill_ids if x in learn],
            "why_you": ev[0][0] if ev and skill_value(v, best.skill_id) > CLAIMED_PROFICIENCY else None,
            "why_skill": labels.get(best.skill_id, best.skill_id).lower() if skill_value(v, best.skill_id) > 0 else None,
            **scored,
            "gate": f["gate"],
            "invitation": invitation_brief(invites.get(role.id)),
            "interested": role.id in interested,
        })
    out.sort(key=lambda o: (-o["h"], -o["suv"]))
    return out


def business_name(db: Session, umkm_id: int) -> str:
    profile = db.get(UmkmProfile, umkm_id)
    if profile and profile.business_name:
        return profile.business_name
    sub = db.scalar(
        select(VerificationSubmission.business_name).where(VerificationSubmission.user_id == umkm_id, VerificationSubmission.is_current.is_(True))
    )
    return sub or "Usaha"


def business_city(db: Session, umkm_id: int) -> str | None:
    profile = db.get(UmkmProfile, umkm_id)
    return profile.city if profile else None


def project_card(db: Session, project: Project, role: ProjectRole, labels: dict[str, str]) -> dict:
    profile = db.get(UmkmProfile, project.umkm_id)
    return {
        "role_name": role.name,
        "title": project.title,
        "business": business_name(db, project.umkm_id),
        "sector": opt.label(opt.SECTORS, profile.sector) if profile and profile.sector else None,
        "city": profile.city if profile else None,
        "work_mode": project.work_mode,
        "project_type": project.project_type,
        "duration": project.duration,
        "hours_per_week": role.hours_per_week,
        "skills": [labels.get(s.skill_id, s.skill_id) for s in project.skills if s.role_id == role.id and s.agreed],
    }


def withdraw_others(db: Session, accepted: Invitation) -> None:
    """After an acceptance: other open invitations for the same role, and this volunteer's
    other open invitations in the same project, are withdrawn."""
    db.execute(
        update(Invitation)
        .where(
            Invitation.status == "sent",
            Invitation.id != accepted.id,
            or_(
                Invitation.role_id == accepted.role_id,
                and_(Invitation.project_id == accepted.project_id, Invitation.volunteer_id == accepted.volunteer_id),
            ),
        )
        .values(status="withdrawn")
    )
