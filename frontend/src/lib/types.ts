/** Shapes returned by the FastAPI backend (see backend/app/schemas.py). */

export type Role = "umkm" | "volunteer" | "admin";
export type VerificationStatus = "none" | "pending" | "approved" | "rejected";

export type Me = {
  user: {
    id: number;
    email: string;
    full_name: string;
    role: Role;
    email_verified: boolean;
    has_password: boolean;
    google_linked: boolean;
  };
  umkm: {
    verification: VerificationStatus;
    reject_reason: string | null;
    reject_note: string | null;
    business_name: string | null;
    profile_completed: boolean;
  } | null;
  volunteer: { onboarding_step: number; onboarding_completed: boolean } | null;
  home: string;
};

export type Option = { value: string; label: string };

export type Meta = {
  google_enabled: boolean;
  ai_enabled: boolean;
  /** SMTP not configured: verification codes are printed in the backend terminal. */
  email_dev_mode: boolean;
  sectors: Option[];
  team_sizes: Option[];
  orders_per_day: Option[];
  sales_channels: Option[];
  devices: Option[];
  languages: Option[];
  work_modes: Option[];
  target_roles: Option[];
  item_roles: Option[];
  motives: Option[];
  provinces: Option[];
  reject_reasons: string[];
  skills: Option[];
};

export type Submission = {
  code: string;
  status: Exclude<VerificationStatus, "none">;
  business_name: string;
  owner_name: string;
  nik: string;
  nib: string;
  ktp_name: string | null;
  ktp_size: number;
  submitted_at: string;
  reviewed_at: string | null;
  reject_reason: string | null;
  reject_note: string | null;
};

export type Verification = {
  status: VerificationStatus;
  submission: Submission | null;
  attempts: number;
};

export type UmkmProfile = {
  business_name: string | null;
  sector: string | null;
  province_code: string | null;
  city: string | null;
  description: string | null;
  team_size: string | null;
  orders_per_day: string | null;
  sales_channels: string[];
  devices: string[];
  completed: boolean;
};

export type ItemType = "experience" | "portfolio" | "certificate";

export type Item = {
  id?: number;
  title: string;
  description: string | null;
  year: number | null;
  role: string | null;
  domain: string | null;
  issuer: string | null;
  url: string | null;
};

export type Onboarding = {
  step: number;
  completed: boolean;
  basics: {
    city: string | null;
    languages: string[];
    hours_per_week: number | null;
    work_mode: string | null;
    available_from: string | null;
    available_until: string | null;
  };
  goals: {
    target_role: string | null;
    skills_to_learn: string[];
    domains_of_interest: string[];
    motives: Record<"values" | "understanding" | "career" | "social", number | null>;
  };
  skills: string[];
  items: Record<ItemType, (Item & { id: number })[]>;
};

export type Check = { ok: boolean | null; label: string };

export type QueueItem = {
  id: number;
  code: string;
  business_name: string;
  owner_name: string;
  sector: string | null;
  city: string | null;
  nik_masked: string;
  nib_masked: string;
  submitted_at: string;
  reviewed_at: string | null;
  status: Exclude<VerificationStatus, "none">;
  notes: number;
};

export type Queue = {
  counts: { pending: number; approved_week: number; rejected_week: number; avg_review_hours: number | null };
  items: QueueItem[];
};

export type AdminDetail = {
  id: number;
  code: string;
  is_current: boolean;
  status: Exclude<VerificationStatus, "none">;
  business_name: string;
  owner_name: string;
  account_name: string;
  email: string;
  nik: string;
  nib: string;
  sector: string | null;
  province: string | null;
  city: string | null;
  description: string | null;
  submitted_at: string;
  reviewed_at: string | null;
  reviewer_name: string | null;
  reject_reason: string | null;
  reject_note: string | null;
  attempt: number;
  ktp: { url: string; name: string | null; mime: string; size: number; width: number | null; height: number | null };
  checks: Check[];
  history: {
    action: "submitted" | "approved" | "rejected" | "reset";
    actor_name: string | null;
    actor_is_owner: boolean;
    reason: string | null;
    note: string | null;
    created_at: string;
  }[];
};

export type EmailStatus = {
  email: string;
  verified: boolean;
  resend_in: number;
  code_minutes: number;
  dev_mode: boolean;
};

export type AnalysisRun = {
  id: number;
  status: "queued" | "running" | "done" | "failed";
  stage: number;
  items_total: number;
  items_done: number;
  skills_dropped: number;
  error: string | null;
  created_at: string;
  finished_at: string | null;
};

export type AnalysisState = {
  ai_enabled: boolean;
  stages: string[];
  analysis: AnalysisRun | null;
  stale: boolean;
  has_evidence_items: boolean;
};

export type Evidence = {
  item_id: number;
  item_title: string;
  item_type: ItemType;
  year: number | null;
  role: string | null;
  quote: string;
};

export type ProfileSkill = {
  skill_id: string;
  label: string;
  status: "evidenced" | "claimed";
  claimed: boolean;
  proficiency: number | null;
  level: "Kuat" | "Sedang" | "Dasar" | null;
  user_confirmed: boolean | null;
  evidence: Evidence[];
};

export type ProfileItem = {
  id: number;
  type: ItemType;
  title: string;
  description: string | null;
  year: number | null;
  role: string | null;
  domain: string | null;
  issuer: string | null;
  url: string | null;
  analysed: boolean;
  skills: string[];
  responsibilities: string[];
  context: { domain: string | null; org_scale: string | null; end_user: string | null; constraints: string[] };
};

export type ProfileView = AnalysisState & { skills: ProfileSkill[]; items: ProfileItem[] };

export type CvItem = Item & { type: ItemType };
