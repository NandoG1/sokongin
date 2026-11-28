"""Request/response bodies. Validation messages are user-facing Indonesian copy."""

from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, EmailStr, Field, field_validator

from app import options as opt

# note: ini dihitung sekali pas server start, jadi kalau server jalan lewat tahun baru harus restart
CURRENT_YEAR = date.today().year


def _clean(s: str | None) -> str | None:
    """Single-line text: trim and collapse inner whitespace."""
    if s is None:
        return None
    return " ".join(s.split()) or None


def _check_subset(values: list[str], allowed: set[str], what: str) -> list[str]:
    unknown = [v for v in values if v not in allowed]
    if unknown:
        raise ValueError(f"Pilihan {what} tidak dikenal.")
    # keep order, drop duplicates
    return list(dict.fromkeys(values))


# ---------------------------------------------------------------- auth


class RegisterIn(BaseModel):
    # admin sengaja gak bisa daftar dari sini, cuma lewat cli create-admin
    role: Literal["umkm", "volunteer"]
    full_name: str = Field(min_length=1, max_length=120)
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)
    accept_terms: bool

    @field_validator("full_name")
    @classmethod
    def _name(cls, v: str) -> str:
        v = _clean(v) or ""
        if len(v) < 2:
            raise ValueError("Tulis nama lengkap Anda.")
        return v

    @field_validator("email")
    @classmethod
    def _email(cls, v: str) -> str:
        return v.strip().lower()

    @field_validator("password")
    @classmethod
    def _password(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("Kata sandi minimal 8 karakter.")
        return v

    @field_validator("accept_terms")
    @classmethod
    def _terms(cls, v: bool) -> bool:
        if not v:
            raise ValueError("Centang persetujuan Syarat & Kebijakan Privasi untuk melanjutkan.")
        return v


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)
    remember: bool = True

    @field_validator("email")
    @classmethod
    def _email(cls, v: str) -> str:
        return v.strip().lower()


class UserOut(BaseModel):
    id: int
    email: str
    full_name: str
    role: str
    email_verified: bool
    has_password: bool
    google_linked: bool


class UmkmState(BaseModel):
    verification: Literal["none", "pending", "approved", "rejected"]
    reject_reason: str | None = None
    reject_note: str | None = None
    business_name: str | None = None
    profile_completed: bool = False


class VolunteerState(BaseModel):
    onboarding_step: int
    onboarding_completed: bool


class MeOut(BaseModel):
    user: UserOut
    umkm: UmkmState | None = None
    volunteer: VolunteerState | None = None
    home: str


# ---------------------------------------------------------------- UMKM


class SubmissionOut(BaseModel):
    code: str
    status: str
    business_name: str
    owner_name: str
    nik: str
    nib: str
    ktp_name: str | None
    ktp_size: int
    submitted_at: datetime
    reviewed_at: datetime | None
    reject_reason: str | None
    reject_note: str | None


class VerificationOut(BaseModel):
    status: Literal["none", "pending", "approved", "rejected"]
    submission: SubmissionOut | None
    attempts: int


class UmkmProfileIn(BaseModel):
    business_name: str = Field(max_length=160)
    sector: str
    province_code: str
    city: str = Field(max_length=80)
    description: str = Field(max_length=1500)
    team_size: str
    orders_per_day: str
    sales_channels: list[str] = Field(default_factory=list, max_length=10)
    devices: list[str] = Field(default_factory=list, max_length=10)

    @field_validator("business_name", "city")
    @classmethod
    def _required_text(cls, v: str, info) -> str:
        v = _clean(v) or ""
        if len(v) < 2:
            raise ValueError("Nama usaha wajib diisi." if info.field_name == "business_name" else "Kota wajib diisi.")
        return v

    @field_validator("description")
    @classmethod
    def _desc(cls, v: str) -> str:
        v = (v or "").strip()
        if len(v) < 10:
            raise ValueError("Ceritakan usaha Anda minimal satu kalimat.")
        return v

    @field_validator("sector")
    @classmethod
    def _sector(cls, v: str) -> str:
        if v not in opt.slugs(opt.SECTORS):
            raise ValueError("Pilih jenis usaha.")
        return v

    @field_validator("province_code")
    @classmethod
    def _province(cls, v: str) -> str:
        if v not in opt.slugs(opt.PROVINCES):
            raise ValueError("Pilih provinsi.")
        return v

    @field_validator("team_size")
    @classmethod
    def _team(cls, v: str) -> str:
        if v not in opt.slugs(opt.TEAM_SIZES):
            raise ValueError("Pilih jumlah orang yang bekerja.")
        return v

    @field_validator("orders_per_day")
    @classmethod
    def _orders(cls, v: str) -> str:
        if v not in opt.slugs(opt.ORDERS_PER_DAY):
            raise ValueError("Pilih perkiraan pesanan per hari.")
        return v

    @field_validator("sales_channels")
    @classmethod
    def _channels(cls, v: list[str]) -> list[str]:
        v = _check_subset(v, opt.slugs(opt.SALES_CHANNELS), "tempat jualan")
        if not v:
            raise ValueError("Pilih minimal satu tempat Anda berjualan.")
        return v

    @field_validator("devices")
    @classmethod
    def _devices(cls, v: list[str]) -> list[str]:
        v = _check_subset(v, opt.slugs(opt.DEVICES), "perangkat")
        if not v:
            raise ValueError("Pilih minimal satu perangkat.")
        return v


class UmkmProfileOut(BaseModel):
    business_name: str | None
    sector: str | None
    province_code: str | None
    city: str | None
    description: str | None
    team_size: str | None
    orders_per_day: str | None
    sales_channels: list[str]
    devices: list[str]
    completed: bool


# ---------------------------------------------------------------- volunteer


class BasicsIn(BaseModel):
    city: str = Field(max_length=80)
    languages: list[str] = Field(max_length=10)
    hours_per_week: int
    work_mode: str
    available_from: date | None = None
    available_until: date | None = None

    @field_validator("city")
    @classmethod
    def _city(cls, v: str) -> str:
        v = _clean(v) or ""
        if len(v) < 2:
            raise ValueError("Kota wajib diisi.")
        return v

    @field_validator("languages")
    @classmethod
    def _langs(cls, v: list[str]) -> list[str]:
        v = _check_subset(v, opt.slugs(opt.LANGUAGES), "bahasa")
        if not v:
            raise ValueError("Pilih minimal satu bahasa.")
        return v

    @field_validator("hours_per_week")
    @classmethod
    def _hours(cls, v: int) -> int:
        if not 1 <= v <= 60:
            raise ValueError("Jam per minggu antara 1 dan 60.")
        return v

    @field_validator("work_mode")
    @classmethod
    def _mode(cls, v: str) -> str:
        if v not in opt.slugs(opt.WORK_MODES):
            raise ValueError("Pilih cara kerja.")
        return v

    @field_validator("available_until")
    @classmethod
    def _range(cls, v: date | None, info) -> date | None:
        # info.data isinya field yang udah divalidasi sebelumnya, jadi available_from udah ada di sini
        start = info.data.get("available_from")
        if v and start and v < start:
            raise ValueError("Tanggal selesai harus setelah tanggal mulai.")
        return v


class ItemIn(BaseModel):
    id: int | None = None
    title: str = Field(max_length=160)
    description: str | None = Field(default=None, max_length=2000)
    year: int | None = None
    role: str | None = None
    domain: str | None = None
    issuer: str | None = Field(default=None, max_length=120)
    url: str | None = Field(default=None, max_length=500)

    @field_validator("title")
    @classmethod
    def _title(cls, v: str) -> str:
        v = _clean(v) or ""
        if len(v) < 2:
            raise ValueError("Judul wajib diisi.")
        return v

    @field_validator("description", "issuer")
    @classmethod
    def _opt_text(cls, v: str | None) -> str | None:
        return (v or "").strip() or None

    @field_validator("url")
    @classmethod
    def _url(cls, v: str | None) -> str | None:
        v = (v or "").strip() or None
        # kalau user cuma nulis "github.com/xxx", otomatis ditambahin https:// di depannya
        if v and not v.startswith(("http://", "https://")):
            v = "https://" + v
        return v

    @field_validator("year")
    @classmethod
    def _year(cls, v: int | None) -> int | None:
        if v is not None and not 1970 <= v <= CURRENT_YEAR + 1:
            raise ValueError(f"Tahun antara 1970 dan {CURRENT_YEAR + 1}.")
        return v

    @field_validator("role")
    @classmethod
    def _role(cls, v: str | None) -> str | None:
        if v is not None and v not in opt.slugs(opt.ITEM_ROLES):
            raise ValueError("Pilih peran Anda.")
        return v

    @field_validator("domain")
    @classmethod
    def _domain(cls, v: str | None) -> str | None:
        if v is not None and v not in opt.slugs(opt.SECTORS):
            raise ValueError("Pilih bidang.")
        return v


class ItemsIn(BaseModel):
    items: list[ItemIn] = Field(max_length=20)


class ItemOut(BaseModel):
    id: int
    title: str
    description: str | None
    year: int | None
    role: str | None
    domain: str | None
    issuer: str | None
    url: str | None


class SkillsIn(BaseModel):
    skill_ids: list[str] = Field(max_length=30)


class Motives(BaseModel):
    values: int = Field(ge=1, le=5)
    understanding: int = Field(ge=1, le=5)
    career: int = Field(ge=1, le=5)
    social: int = Field(ge=1, le=5)


class GoalsIn(BaseModel):
    target_role: str
    skills_to_learn: list[str] = Field(default_factory=list, max_length=10)
    domains_of_interest: list[str] = Field(max_length=10)
    motives: Motives

    @field_validator("target_role")
    @classmethod
    def _role(cls, v: str) -> str:
        if v not in opt.slugs(opt.TARGET_ROLES):
            raise ValueError("Pilih peran yang Anda tuju.")
        return v

    @field_validator("domains_of_interest")
    @classmethod
    def _domains(cls, v: list[str]) -> list[str]:
        v = _check_subset(v, opt.slugs(opt.SECTORS), "jenis usaha")
        if not v:
            raise ValueError("Pilih minimal satu jenis usaha yang ingin Anda bantu.")
        return v


class OnboardingOut(BaseModel):
    step: int
    completed: bool
    basics: dict
    goals: dict
    skills: list[str]
    items: dict[str, list[ItemOut]]


# ---------------------------------------------------------------- admin


# dua checkbox pemeriksaan manual admin, dua-duanya harus true baru bisa approve
class ApproveIn(BaseModel):
    nik_matches_ktp: bool
    nib_active: bool


class RejectIn(BaseModel):
    reason: str
    note: str | None = Field(default=None, max_length=500)

    @field_validator("reason")
    @classmethod
    def _reason(cls, v: str) -> str:
        if v not in opt.REJECT_REASONS:
            raise ValueError("Pilih alasan penolakan.")
        return v

    @field_validator("note")
    @classmethod
    def _note(cls, v: str | None) -> str | None:
        return (v or "").strip() or None
