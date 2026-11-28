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
  project_types: Option[];
  start_prefs: Option[];
  durations: Option[];
  priorities: Option[];
  hide_reasons: string[];
  decline_reasons: string[];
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

/* ------------------------------------------------------------------ help requests (UMKM) */

export type ProjectStatus = "analyzing" | "questions" | "deriving" | "review" | "published" | "failed" | "closed";
export type Priority = "must_have" | "nice_to_have";

export type QuestionOption = { value: string; label: string; detail: string; pros: string[]; cons: string[] };
export type Question = { id: string; question: string; about: string; need_refs: string[]; options: QuestionOption[] };

export type ProjectNeed = { code: string; text: string; origin: string | null; source: "ai" | "derived" };

export type ProjectSkill = {
  skill_id: string;
  label: string;
  priority: Priority;
  ai_priority: Priority | null;
  need_refs: string[];
  reason: string | null;
  want: string | null;
  can: string | null;
  agreed: boolean;
  source: "ai" | "owner";
  role_id: number | null;
};

export type ProjectRole = {
  id: number;
  name: string;
  hours_per_week: number;
  skills: { skill_id: string; label: string; priority: Priority }[];
  responsibilities: { code: string; text: string; need_refs: string[] }[];
  filled_by: { volunteer_id: number; name: string; email: string } | null;
  invites_pending: number;
};

export type InvitationStatus = "sent" | "accepted" | "declined" | "expired" | "withdrawn";

export type Project = {
  id: number;
  title: string | null;
  status: ProjectStatus;
  stage: number;
  stages: string[];
  error: string | null;
  about: string;
  needs_text: string;
  project_type: string;
  team_size: number;
  work_mode: string;
  start_pref: string;
  duration: string;
  questions: Question[];
  answers: Record<string, string>;
  needs: ProjectNeed[];
  skills: ProjectSkill[];
  roles: ProjectRole[];
  context: { domain: string | null; org_scale: string | null; end_user: string | null; constraints: string[] };
  opportunity: { impact?: string; outputs?: string[]; practice: string[] };
  flags: string[];
  invitation_counts: Record<"sent" | "accepted" | "declined" | "expired", number>;
  created_at: string;
  published_at: string | null;
  closed_at: string | null;
};

export type ProjectListItem = Pick<
  Project,
  "id" | "title" | "status" | "project_type" | "team_size" | "duration" | "created_at" | "published_at" | "roles" | "invitation_counts"
>;

export type ProjectList = {
  items: ProjectListItem[];
  actions: {
    project_id: number;
    role_id: number;
    role_name: string;
    status: "accepted" | "declined";
    volunteer_name: string;
    decline_reason: string | null;
    responded_at: string | null;
  }[];
};

/* ------------------------------------------------------------------ matching */

export type InvitationBrief = {
  id: number;
  status: InvitationStatus;
  created_at: string;
  expires_at: string;
  decline_reason: string | null;
  response_note: string | null;
};

export type Facets = { skill: number; responsibility: number | null; context: number; availability: number };

export type Score = {
  facets: Facets;
  suv: number;
  svu: number;
  h: number;
  tag: string;
  chain: string[] | null;
  gap: string;
  goal_text: string;
  gate: boolean;
  filter?: string | null;
};

export type Candidate = Omit<Score, "gate" | "filter"> & {
  volunteer_id: number;
  name: string;
  city: string | null;
  work_mode: string | null;
  hours_per_week: number | null;
  interested: boolean;
  invitation: InvitationBrief | null;
};

export type TeamSuggestion = {
  members: { role_id: number; role_name: string; volunteer_id: number; name: string }[];
  must_covered: number;
  must_total: number;
  nice_covered: number;
  nice_total: number;
};

export type Recommendations = {
  project: Project;
  role_id: number;
  candidates: Candidate[];
  counts: { checked: number; eligible: number; gate_passed: number; hidden: number };
  weights: { method: "subjective" | "subjective+ewm"; weights: Record<string, number> };
  team: TeamSuggestion | null;
  hide_reasons: string[];
};

export type VolunteerForUmkm = {
  volunteer_id: number;
  name: string;
  email: string | null;
  city: string | null;
  work_mode: string | null;
  hours_per_week: number | null;
  languages: string[];
  skills: ProfileSkill[];
  items: ProfileItem[];
  goals: { target_role: string | null; skills_to_learn: string[]; domains: string[] };
  role: { id: number; name: string };
  score: Score | null;
  invitation: InvitationBrief | null;
  role_filled: boolean;
  project_status: ProjectStatus;
};

export type InvitationRow = InvitationBrief & {
  role_id: number;
  role_name: string;
  volunteer_id: number;
  volunteer_name: string;
  volunteer_email: string | null;
  message: string | null;
  responded_at: string | null;
};

export type ProjectCard = {
  role_id: number;
  project_id: number;
  role_name: string;
  title: string | null;
  business: string;
  sector: string | null;
  city: string | null;
  work_mode: string;
  project_type: string;
  duration: string;
  hours_per_week: number;
  skills: string[];
};

export type Opportunity = ProjectCard & {
  practice: string[];
  why_you: string | null;
  why_skill: string | null;
  suv: number;
  svu: number;
  h: number;
  tag: string;
  gate: boolean;
  invitation: InvitationBrief | null;
  interested: boolean;
};

export type Opportunities = {
  profile_ready: boolean;
  paused_until: string | null;
  invites_waiting: number;
  items: Opportunity[];
};

export type OpportunityDetail = Omit<ProjectCard, "skills"> & {
  project_status: ProjectStatus;
  about: string;
  tasks: { code: string; text: string }[];
  skills: { label: string; priority: Priority; mine: { status: "evidenced" | "claimed" | "learning" | "none"; level: string | null; evidence: string | null } }[];
  context: { org_scale: string | null; end_user: string | null; constraints: string[] };
  gain: { practice: string[]; all_skills: string[]; impact?: string | null; outputs: string[] };
  score: Score;
  goal_text: string;
  other_roles: { name: string; filled_by: string | null; email: string | null }[];
  role_filled: boolean;
  invitation: (InvitationBrief & { message: string | null }) | null;
  interested: boolean;
  owner: { name: string; email: string } | null;
  decline_reasons: string[];
};

export type VolunteerInvitation = InvitationBrief & {
  role_id: number;
  role_name: string;
  business: string;
  title: string | null;
  message: string | null;
  responded_at: string | null;
};

export type VolunteerInvitations = { waiting: VolunteerInvitation[]; answered: VolunteerInvitation[]; closed: VolunteerInvitation[] };
