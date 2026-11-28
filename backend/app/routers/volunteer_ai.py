"""Volunteer profile analysis with Gemini: prototype screens v-analyze, v-confirm,
v-profile, v-preview and "Impor dari CV (PDF)". The pipeline itself is in app/analysis.py."""

from datetime import UTC, datetime

from fastapi import APIRouter, BackgroundTasks, File, UploadFile
from pydantic import BaseModel
from sqlalchemy import select

from app import analysis as an
from app import options as opt
from app.config import get_settings
from app.deps import DB, ApiError, VolunteerUser
from app.models import (
    ItemExtraction,
    ItemType,
    Skill,
    SkillFeedback,
    User,
    VolunteerAnalysis,
    VolunteerSkill,
    VolunteerSkillEvidence,
)

router = APIRouter(prefix="/api/volunteer", tags=["volunteer-analysis"])

CV_MAX_BYTES = 5 * 1024 * 1024
STAGES = [
    "Memecah pengalaman dan proyek jadi item",
    "Mencari keahlian, tugas, dan konteks di tiap item",
    "Mencocokkan setiap keahlian dengan kutipan dari teks Anda",
    "Menghitung seberapa kuat setiap keahlian",
]


def _analysis_out(db, user: User, a: VolunteerAnalysis | None) -> dict:
    items = an.load_items(db, user.id)
    return {
        "ai_enabled": get_settings().ai_enabled,
        "stages": STAGES,
        "analysis": None
        if a is None
        else {
            "id": a.id,
            "status": a.status,
            "stage": a.stage,
            "items_total": a.items_total,
            "items_done": a.items_done,
            "skills_dropped": a.skills_dropped,
            "error": a.error,
            "created_at": a.created_at,
            "finished_at": a.finished_at,
        },
        # The profile changed since the last finished analysis -> offer "Analisis ulang".
        "stale": bool(a and a.status == "done" and a.items_hash != an.items_fingerprint(items)),
        "has_evidence_items": any(i.type in (ItemType.experience, ItemType.portfolio) for i in items),
    }


@router.get("/analysis")
def get_analysis(user: VolunteerUser, db: DB):
    return _analysis_out(db, user, an.current_analysis(db, user.id))


@router.post("/analysis", status_code=202)
def start_analysis(user: VolunteerUser, db: DB, tasks: BackgroundTasks):
    """"Analisis profil saya": starts the run in the background (the screen polls GET)."""
    if not get_settings().ai_enabled:
        raise ApiError(503, "Analisis AI belum aktif: GEMINI_API_KEY belum diisi di server.")
    a = an.current_analysis(db, user.id)
    # kalau masih ada analisis yang jalan, balikin yang itu aja biar gak dobel
    if a is not None and a.status in ("queued", "running"):
        return _analysis_out(db, user, a)
    items = an.load_items(db, user.id)
    if not any(i.type in (ItemType.experience, ItemType.portfolio) for i in items):
        raise ApiError(422, "Tambahkan minimal satu pengalaman atau proyek sebelum dianalisis.", "step:1")
    a = VolunteerAnalysis(volunteer_id=user.id, status="queued", items_total=len(items))
    db.add(a)
    db.commit()
    # dijalanin di background setelah response dikirim, frontend tinggal polling GET /analysis
    tasks.add_task(an.run_analysis, a.id)
    return _analysis_out(db, user, a)


def _label(options: list[opt.Option], value: str | None) -> str | None:
    return opt.label(options, value) if value and value != "unknown" else None


@router.get("/profile-view")
def profile_view(user: VolunteerUser, db: DB):
    """Everything v-confirm, v-profile and v-preview need, from the stored analysis."""
    return {**_analysis_out(db, user, an.current_analysis(db, user.id)), **profile_data(db, user.id)}


def profile_data(db, user_id: int) -> dict:
    """Skills (with evidence quotes) and items (with lenses) of one volunteer. Also used for
    the UMKM's view of a recommended volunteer (prototype u-vol)."""
    items = an.load_items(db, user_id)
    by_id = {i.id: i for i in items}
    labels = dict(db.execute(select(Skill.id, Skill.label)).all())
    rows = list(db.execute(select(VolunteerSkill).where(VolunteerSkill.volunteer_id == user_id)).scalars())
    evidence = list(db.execute(select(VolunteerSkillEvidence).where(VolunteerSkillEvidence.volunteer_id == user_id)).scalars())
    # [-1] itu cuma pengganjal biar IN () gak kosong kalau relawan belum punya item
    extractions = {
        e.item_id: e
        for e in db.execute(select(ItemExtraction).where(ItemExtraction.item_id.in_(list(by_id) or [-1]))).scalars()
    }

    ev_by_skill: dict[str, list[dict]] = {}
    skills_by_item: dict[int, list[str]] = {}
    for e in evidence:
        it = by_id.get(e.item_id)
        if it is None:
            continue
        ev_by_skill.setdefault(e.skill_id, []).append(
            {"item_id": it.id, "item_title": it.title, "item_type": it.type.value, "year": it.year, "role": it.role, "quote": e.evidence_quote}
        )
        skills_by_item.setdefault(it.id, []).append(e.skill_id)

    skills = []
    for r in rows:
        skills.append(
            {
                "skill_id": r.skill_id,
                "label": labels.get(r.skill_id, r.skill_id),
                "status": r.status,
                "claimed": r.claimed,
                "proficiency": r.proficiency,
                "level": an.level(r.proficiency),
                "user_confirmed": r.user_confirmed,
                "evidence": sorted(ev_by_skill.get(r.skill_id, []), key=lambda x: -(x["year"] or 0)),
            }
        )
    # urutan: yang ada bukti dulu, terus skor tertinggi, terus abjad
    skills.sort(key=lambda s: (s["status"] != "evidenced", -(s["proficiency"] or 0), s["label"]))

    out_items = []
    for it in items:
        x = extractions.get(it.id)
        ctx = (x.context if x else None) or {}
        out_items.append(
            {
                "id": it.id,
                "type": it.type.value,
                "title": it.title,
                "description": it.description,
                "year": it.year,
                "role": it.role,
                "domain": it.domain,
                "issuer": it.issuer,
                "url": it.url,
                "analysed": x is not None,
                "skills": [labels.get(s, s) for s in skills_by_item.get(it.id, [])],
                "responsibilities": list(x.responsibilities) if x else [],
                "context": {
                    "domain": _label(opt.SECTORS, ctx.get("domain")),
                    "org_scale": _label(opt.ORG_SCALES, ctx.get("org_scale")),
                    "end_user": _label(opt.END_USERS, ctx.get("end_user")),
                    "constraints": [opt.label(opt.CONSTRAINTS, c) for c in ctx.get("constraints", [])],
                },
            }
        )
    return {"skills": skills, "items": out_items}


class FeedbackIn(BaseModel):
    verdict: str


@router.post("/skills/{skill_id}/feedback")
def skill_feedback(skill_id: str, body: FeedbackIn, user: VolunteerUser, db: DB):
    """V5: "Benar" / "Tidak tepat". The latest answer is kept on the skill; every click is
    also logged in skill_feedback for measuring how often the AI is right."""
    if body.verdict not in ("correct", "incorrect"):
        raise ApiError(422, "Pilihan tidak dikenal.")
    row = db.execute(
        select(VolunteerSkill).where(VolunteerSkill.volunteer_id == user.id, VolunteerSkill.skill_id == skill_id)
    ).scalar_one_or_none()
    if row is None or row.status != "evidenced":
        raise ApiError(404, "Keahlian ini tidak ada di hasil analisis Anda.")
    row.user_confirmed = body.verdict == "correct"
    row.confirmed_at = datetime.now(UTC)
    a = an.current_analysis(db, user.id)
    db.add(SkillFeedback(volunteer_id=user.id, skill_id=skill_id, verdict=body.verdict, analysis_id=a.id if a else None))
    db.commit()
    return {"skill_id": skill_id, "user_confirmed": row.user_confirmed}


@router.post("/cv")
def import_cv(user: VolunteerUser, file: UploadFile = File(...)):
    """"Impor dari CV (PDF)": Gemini splits the CV into items for the volunteer to review.
    Nothing is saved here and the PDF is not stored."""
    if not get_settings().ai_enabled:
        raise ApiError(503, "Impor CV butuh AI, tapi GEMINI_API_KEY belum diisi di server.")
    data = file.file.read(CV_MAX_BYTES + 1)
    if len(data) > CV_MAX_BYTES:
        raise ApiError(413, "File CV terlalu besar. Maksimal 5 MB.", "file")
    # cek magic bytes "%PDF-" di awal file, bukan dari nama file / content-type
    if not data.startswith(b"%PDF-"):
        raise ApiError(422, "File harus berformat PDF.", "file")
    try:
        items = an.parse_cv(data)
    except an.AiError as exc:
        raise ApiError(502, str(exc)) from exc
    if not items:
        raise ApiError(422, "Tidak ada pengalaman atau proyek yang bisa dibaca dari CV ini.", "file")
    return {"items": items}
