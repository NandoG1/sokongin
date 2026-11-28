"""Database tables.

Volunteer tables follow the names proposed in CONTEXT_SOKONGIN.md section 7.3
(volunteer_items, volunteer_skills, ...) so the matching pipeline can build on them later.
"""

import enum
from datetime import date, datetime

from sqlalchemy import (
    ARRAY,
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    Enum,
    ForeignKey,
    Index,
    Integer,
    SmallInteger,
    String,
    Text,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base


def _enum(cls: type[enum.Enum], name: str) -> Enum:
    # Stored as VARCHAR + CHECK constraint instead of a native Postgres enum, so adding a
    # value later is a simple migration.
    return Enum(cls, name=name, native_enum=False, create_constraint=True, length=20,
                values_callable=lambda e: [m.value for m in e])


class Role(str, enum.Enum):
    umkm = "umkm"
    volunteer = "volunteer"
    admin = "admin"


class VerificationStatus(str, enum.Enum):
    pending = "pending"
    approved = "approved"
    rejected = "rejected"


class VerificationAction(str, enum.Enum):
    submitted = "submitted"
    approved = "approved"
    rejected = "rejected"
    reset = "reset"


class ItemType(str, enum.Enum):
    experience = "experience"
    portfolio = "portfolio"
    certificate = "certificate"


# tabel akun utama, dipakai bareng sama umkm, relawan, dan admin (dibedain lewat kolom role)
class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(254), unique=True, index=True)
    full_name: Mapped[str] = mapped_column(String(120))
    # Null for accounts created with Google only.
    password_hash: Mapped[str | None] = mapped_column(String(255))
    google_sub: Mapped[str | None] = mapped_column(String(255), unique=True)
    role: Mapped[Role] = mapped_column(_enum(Role, "user_role"))
    # Set by the 6-digit email code, or immediately for Google sign-ups (Google verified it).
    email_verified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    terms_accepted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    last_login_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    umkm_profile: Mapped["UmkmProfile | None"] = relationship(back_populates="user", uselist=False)
    volunteer_profile: Mapped["VolunteerProfile | None"] = relationship(back_populates="user", uselist=False)


class UserSession(Base):
    __tablename__ = "sessions"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    # SHA-256 of the cookie token; the raw token is never stored.
    token_hash: Mapped[str] = mapped_column(String(64), unique=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    user_agent: Mapped[str | None] = mapped_column(String(300))

    user: Mapped[User] = relationship()


class EmailVerification(Base):
    """One emailed 6-digit code. Only an HMAC of the code is stored."""

    __tablename__ = "email_verifications"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    email: Mapped[str] = mapped_column(String(254))
    code_hash: Mapped[str] = mapped_column(String(64))
    attempts: Mapped[int] = mapped_column(SmallInteger, default=0, server_default="0")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    consumed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class UmkmProfile(Base):
    """Business profile ("Profil usaha"). Can be filled while verification is pending."""

    __tablename__ = "umkm_profiles"

    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    business_name: Mapped[str | None] = mapped_column(String(160))
    sector: Mapped[str | None] = mapped_column(String(40))
    province_code: Mapped[str | None] = mapped_column(String(2))
    city: Mapped[str | None] = mapped_column(String(80))
    description: Mapped[str | None] = mapped_column(Text)
    team_size: Mapped[str | None] = mapped_column(String(20))
    orders_per_day: Mapped[str | None] = mapped_column(String(20))
    sales_channels: Mapped[list[str]] = mapped_column(ARRAY(String(40)), default=list, server_default="{}")
    devices: Mapped[list[str]] = mapped_column(ARRAY(String(40)), default=list, server_default="{}")
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    user: Mapped[User] = relationship(back_populates="umkm_profile")


class VerificationSubmission(Base):
    """One NIK/NIB submission. A resubmission after rejection is a new row; the newest
    row per UMKM has is_current = true, older rows are kept for the audit trail."""

    __tablename__ = "verification_submissions"
    __table_args__ = (
        # partial unique index: satu user cuma boleh punya satu pengajuan yang is_current = true
        Index("uq_verification_current", "user_id", unique=True, postgresql_where="is_current"),
        CheckConstraint("nik ~ '^[0-9]{16}$'", name="ck_verification_nik_digits"),
        CheckConstraint("nib ~ '^[0-9]{13}$'", name="ck_verification_nib_digits"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    is_current: Mapped[bool] = mapped_column(Boolean, default=True, server_default="true")
    business_name: Mapped[str] = mapped_column(String(160))
    owner_name: Mapped[str] = mapped_column(String(120))
    nik: Mapped[str] = mapped_column(String(16), index=True)
    nib: Mapped[str] = mapped_column(String(13), index=True)
    # Relative to settings.storage_dir; files live outside any public folder.
    ktp_path: Mapped[str] = mapped_column(String(255))
    ktp_mime: Mapped[str] = mapped_column(String(40))
    ktp_size: Mapped[int] = mapped_column(Integer)
    ktp_original_name: Mapped[str | None] = mapped_column(String(255))
    ktp_width: Mapped[int | None] = mapped_column(Integer)
    ktp_height: Mapped[int | None] = mapped_column(Integer)
    consent_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    status: Mapped[VerificationStatus] = mapped_column(
        _enum(VerificationStatus, "verification_status"), default=VerificationStatus.pending, index=True
    )
    reject_reason: Mapped[str | None] = mapped_column(String(200))
    reject_note: Mapped[str | None] = mapped_column(Text)
    submitted_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    reviewed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    reviewed_by: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))

    # foreign_keys harus ditulis eksplisit karena ada 2 FK ke tabel users (pemilik & reviewer)
    user: Mapped[User] = relationship(foreign_keys=[user_id])
    reviewer: Mapped[User | None] = relationship(foreign_keys=[reviewed_by])
    events: Mapped[list["VerificationEvent"]] = relationship(
        back_populates="submission", order_by="VerificationEvent.created_at"
    )

    @property
    def code(self) -> str:
        # Matches the prototype's "VRF-2611-018" look: VRF-<yymm>-<id>.
        return f"VRF-{self.submitted_at:%y%m}-{self.id:03d}"


# log riwayat tiap pengajuan (kirim, disetujui, ditolak, reset), buat ditampilin di halaman admin
class VerificationEvent(Base):
    __tablename__ = "verification_events"

    id: Mapped[int] = mapped_column(primary_key=True)
    submission_id: Mapped[int] = mapped_column(
        ForeignKey("verification_submissions.id", ondelete="CASCADE"), index=True
    )
    actor_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    action: Mapped[VerificationAction] = mapped_column(_enum(VerificationAction, "verification_action"))
    reason: Mapped[str | None] = mapped_column(String(200))
    note: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    submission: Mapped[VerificationSubmission] = relationship(back_populates="events")
    actor: Mapped[User | None] = relationship()


class VolunteerProfile(Base):
    """Availability + goals ("Dasar", "Tujuan" steps). Goals never feed skills (D8)."""

    __tablename__ = "volunteer_profiles"
    __table_args__ = (
        CheckConstraint("hours_per_week IS NULL OR hours_per_week BETWEEN 1 AND 60", name="ck_volunteer_hours"),
        *[
            CheckConstraint(f"motive_{m} IS NULL OR motive_{m} BETWEEN 1 AND 5", name=f"ck_volunteer_motive_{m}")
            for m in ("values", "understanding", "career", "social")
        ],
    )

    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    city: Mapped[str | None] = mapped_column(String(80))
    languages: Mapped[list[str]] = mapped_column(ARRAY(String(10)), default=list, server_default="{}")
    hours_per_week: Mapped[int | None] = mapped_column(SmallInteger)
    work_mode: Mapped[str | None] = mapped_column(String(20))
    available_from: Mapped[date | None] = mapped_column(Date)
    available_until: Mapped[date | None] = mapped_column(Date)
    target_role: Mapped[str | None] = mapped_column(String(40))
    skills_to_learn: Mapped[list[str]] = mapped_column(ARRAY(String(60)), default=list, server_default="{}")
    domains_of_interest: Mapped[list[str]] = mapped_column(ARRAY(String(40)), default=list, server_default="{}")
    motive_values: Mapped[int | None] = mapped_column(SmallInteger)
    motive_understanding: Mapped[int | None] = mapped_column(SmallInteger)
    motive_career: Mapped[int | None] = mapped_column(SmallInteger)
    motive_social: Mapped[int | None] = mapped_column(SmallInteger)
    # Last onboarding step the volunteer reached (0-5), so they can resume.
    onboarding_step: Mapped[int] = mapped_column(SmallInteger, default=0, server_default="0")
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    user: Mapped[User] = relationship(back_populates="volunteer_profile")


class VolunteerItem(Base):
    """One experience, portfolio project or certificate. Kept as separate items because the
    matching design embeds and extracts per item (CONTEXT_SOKONGIN.md section 5)."""

    __tablename__ = "volunteer_items"

    id: Mapped[int] = mapped_column(primary_key=True)
    volunteer_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    type: Mapped[ItemType] = mapped_column(_enum(ItemType, "item_type"))
    title: Mapped[str] = mapped_column(String(160))
    description: Mapped[str | None] = mapped_column(Text)
    year: Mapped[int | None] = mapped_column(SmallInteger)
    role: Mapped[str | None] = mapped_column(String(20))  # lead | contributor
    domain: Mapped[str | None] = mapped_column(String(40))
    issuer: Mapped[str | None] = mapped_column(String(120))  # certificates
    url: Mapped[str | None] = mapped_column(String(500))
    position: Mapped[int] = mapped_column(SmallInteger, default=0, server_default="0")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


# daftar master skill, isinya di-seed dari migration pertama
class Skill(Base):
    __tablename__ = "skills"

    id: Mapped[str] = mapped_column(String(60), primary_key=True)
    label: Mapped[str] = mapped_column(String(120))
    is_provisional: Mapped[bool] = mapped_column(Boolean, default=True, server_default="true")


class VolunteerSkill(Base):
    """One skill of a volunteer (D7). A row exists when the volunteer typed the skill
    (`claimed = true`) and/or the profile analysis found evidence for it
    (`status = 'evidenced'`, with `proficiency` computed in code, CONTEXT §5.5)."""

    __tablename__ = "volunteer_skills"

    volunteer_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    skill_id: Mapped[str] = mapped_column(ForeignKey("skills.id", ondelete="CASCADE"), primary_key=True)
    status: Mapped[str] = mapped_column(String(20), default="claimed", server_default="claimed")  # claimed | evidenced
    claimed: Mapped[bool] = mapped_column(Boolean, default=True, server_default="true")
    proficiency: Mapped[float | None]
    # Volunteer's answer on the confirmation screen (V5): true = "Benar", false = "Tidak tepat".
    user_confirmed: Mapped[bool | None] = mapped_column(Boolean)
    confirmed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    skill: Mapped[Skill] = relationship()


class VolunteerAnalysis(Base):
    """One run of the volunteer profile analysis (CONTEXT §5.4, V2–V3)."""

    __tablename__ = "volunteer_analyses"

    id: Mapped[int] = mapped_column(primary_key=True)
    volunteer_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    status: Mapped[str] = mapped_column(String(20), default="queued")  # queued | running | done | failed
    stage: Mapped[int] = mapped_column(SmallInteger, default=0, server_default="0")  # 0-4, for the progress screen
    items_total: Mapped[int] = mapped_column(SmallInteger, default=0, server_default="0")
    items_done: Mapped[int] = mapped_column(SmallInteger, default=0, server_default="0")
    model: Mapped[str | None] = mapped_column(String(80))
    # Fingerprint of the items + claimed skills analysed, to tell when the profile changed since.
    items_hash: Mapped[str | None] = mapped_column(String(64))
    skills_dropped: Mapped[int] = mapped_column(SmallInteger, default=0, server_default="0")
    error: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    finished_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class ItemExtraction(Base):
    """The non-skill lenses of one item (CONTEXT §5.3): tool-agnostic responsibilities and
    structured context. Skills live in VolunteerSkillEvidence."""

    __tablename__ = "item_extractions"

    item_id: Mapped[int] = mapped_column(ForeignKey("volunteer_items.id", ondelete="CASCADE"), primary_key=True)
    analysis_id: Mapped[int] = mapped_column(ForeignKey("volunteer_analyses.id", ondelete="CASCADE"), index=True)
    responsibilities: Mapped[list[str]] = mapped_column(ARRAY(Text), default=list, server_default="{}")
    context: Mapped[dict] = mapped_column(JSONB, default=dict, server_default="{}")
    raw: Mapped[dict] = mapped_column(JSONB, default=dict, server_default="{}")  # model output, for auditing
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class VolunteerSkillEvidence(Base):
    """Skill ↔ item ↔ quote. Only quotes found verbatim in the item text are kept."""

    __tablename__ = "volunteer_skill_evidence"

    id: Mapped[int] = mapped_column(primary_key=True)
    volunteer_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    skill_id: Mapped[str] = mapped_column(ForeignKey("skills.id", ondelete="CASCADE"))
    item_id: Mapped[int] = mapped_column(ForeignKey("volunteer_items.id", ondelete="CASCADE"), index=True)
    analysis_id: Mapped[int] = mapped_column(ForeignKey("volunteer_analyses.id", ondelete="CASCADE"))
    evidence_quote: Mapped[str] = mapped_column(Text)
    contribution: Mapped[float]  # role_weight × recency_weight of the item


class SkillFeedback(Base):
    """Every "Benar" / "Tidak tepat" click, kept as an evaluation log (CONTEXT §5.4 V5)."""

    __tablename__ = "skill_feedback"

    id: Mapped[int] = mapped_column(primary_key=True)
    volunteer_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    skill_id: Mapped[str] = mapped_column(ForeignKey("skills.id", ondelete="CASCADE"))
    analysis_id: Mapped[int | None] = mapped_column(ForeignKey("volunteer_analyses.id", ondelete="SET NULL"))
    verdict: Mapped[str] = mapped_column(String(20))  # correct | incorrect
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
