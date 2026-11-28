from fastapi import APIRouter
from sqlalchemy import select

from app import options as opt
from app.config import get_settings
from app.deps import DB
from app.models import Skill

router = APIRouter(prefix="/api", tags=["meta"])


# ubah tuple (value, label) jadi dict biar gampang dipakai di dropdown frontend
def _opts(options: list[opt.Option]) -> list[dict[str, str]]:
    return [{"value": v, "label": label} for v, label in options]


@router.get("/meta")
def meta(db: DB):
    """Choice lists for every form, so the web app never hard-codes them."""
    skills = db.execute(select(Skill).order_by(Skill.label)).scalars().all()
    return {
        "google_enabled": get_settings().google_enabled,
        "ai_enabled": get_settings().ai_enabled,
        "email_dev_mode": not get_settings().email_enabled,
        "sectors": _opts(opt.SECTORS),
        "team_sizes": _opts(opt.TEAM_SIZES),
        "orders_per_day": _opts(opt.ORDERS_PER_DAY),
        "sales_channels": _opts(opt.SALES_CHANNELS),
        "devices": _opts(opt.DEVICES),
        "languages": _opts(opt.LANGUAGES),
        "work_modes": _opts(opt.WORK_MODES),
        "target_roles": _opts(opt.TARGET_ROLES),
        "item_roles": _opts(opt.ITEM_ROLES),
        "motives": _opts(opt.MOTIVES),
        "provinces": _opts(opt.PROVINCES),
        "reject_reasons": opt.REJECT_REASONS,
        "project_types": _opts(opt.PROJECT_TYPES),
        "start_prefs": _opts(opt.START_PREFS),
        "durations": _opts(opt.DURATIONS),
        "priorities": _opts(opt.PRIORITIES),
        "hide_reasons": opt.HIDE_REASONS,
        "decline_reasons": opt.DECLINE_REASONS,
        "skills": [{"value": s.id, "label": s.label} for s in skills],
    }


# endpoint simpel buat ngecek server nyala atau nggak
@router.get("/health")
def health():
    return {"ok": True}
