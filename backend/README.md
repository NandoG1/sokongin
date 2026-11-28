# Sokongin — Backend (FastAPI)

FastAPI + SQLAlchemy 2 + Alembic on PostgreSQL. Handles accounts (email/password with a 6-digit
email code, and Google), UMKM verification (NIK, NIB, KTP photo), the business profile, volunteer
onboarding, the Gemini-based volunteer profile analysis and CV import, and the admin verification queue.

The browser never calls this API directly: the Next.js app rewrites `/api/*` to it, so the session
cookie and Google OAuth redirects all live on the web app's origin (`http://localhost:3000`).

## Requirements

- Python 3.12 and [uv](https://docs.astral.sh/uv/)
- PostgreSQL (tested on 18)

## First-time setup

```bash
cd backend
uv sync                                   # create .venv and install dependencies
# edit .env: put your PostgreSQL password in DATABASE_URL
uv run python -m app.cli create-db        # creates the "sokongin" database if missing
uv run alembic upgrade head               # creates tables + seeds the provisional skill list
uv run python -m app.cli create-admin     # asks for the admin email + password
```

There is no public sign-up for admins; `create-admin` is the only way to make one (running it again
with the same email resets that admin's password).

## Run

```bash
uv run uvicorn app.main:app --reload --reload-dir app --port 8010
```

`--reload-dir app` keeps the auto-reload away from `.venv` (installing a package there otherwise
triggers a reload that can hang). Changes to `.env` need a manual restart.

Port **8010** is used because 8000 is taken by another program on the development laptop. If you
change it, set `API_INTERNAL_URL` for the frontend (see `frontend/.env.example`).

Interactive API docs: http://127.0.0.1:8010/docs

## Settings (`.env`)

| Variable | Meaning |
|---|---|
| `DATABASE_URL` | `postgresql+psycopg://USER:PASSWORD@HOST:PORT/DBNAME` (a plain `postgresql://` / `postgres://` URL is switched to psycopg automatically) |
| `STORAGE_DIR` | Folder for KTP photos (default `backend/storage`). On Railway: the volume mount path, e.g. `/data`. |
| `PUBLIC_URL` | Origin the browser uses (the Next.js app). Used to build the Google redirect URI. |
| `SECRET_KEY` | Long random string; signs the short-lived Google OAuth state cookie. |
| `COOKIE_SECURE` | `true` when served over HTTPS. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Optional. Without them the Google button shows "not enabled". |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | Sends the verification codes. Empty `SMTP_HOST` = development mode: the code is printed in the API terminal (look for `DEV EMAIL`). Port 465 uses SSL, anything else STARTTLS. |
| `BREVO_API_KEY`, `BREVO_SENDER` | Sends the codes through Brevo's HTTPS API instead of SMTP (takes precedence when set). Use this on Railway, which blocks outbound SMTP below the Pro plan. The sender must be verified in Brevo, and API IP blocking must be off (Railway's outbound IP changes). Delivery errors are logged as `Brevo rejected the email ...`. |
| `GEMINI_EMBEDDING_MODEL` | Embeddings for responsibility fit in matching (default `gemini-embedding-001`, 768 dims). |
| `INVITATION_DAYS`, `PASSWORD_RESET_MINUTES` | Invitation deadline (default 5 days) and reset-link lifetime (default 30 minutes). |
| `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_FALLBACK_MODEL` | Volunteer profile analysis, CV import and help-request reading. Calls retry with backoff on 429/5xx (waiting as long as Google asks on free-tier per-minute limits, up to 60 s), then switch to the fallback model; a model that just failed is skipped for 2 minutes. Tested 2026-11-27 on a free-tier key: `gemini-3.5-flash-lite` answered in ~1 s while the 3.6/3.7/3.8 flash models were often overloaded (503/504). Without a key those buttons are disabled and skills stay "claimed". Run `uv run python -m app.cli gemini-check` to list the models your key can use and test one call. |

### Enabling Google sign-in

1. Google Cloud Console → *APIs & Services* → *Credentials* → *Create credentials* → *OAuth client ID*.
2. Application type: **Web application**.
3. Authorized redirect URI: `http://localhost:3000/api/auth/google/callback`
4. Copy the client ID and secret into `.env`, restart the API.

Reference: https://developers.google.com/identity/protocols/oauth2/web-server

## Deploy (Supabase + Railway + Vercel)

PostgreSQL on Supabase, this API on Railway with a volume for KTP photos, the Next.js app on
Vercel. Put all three in Singapore. Pushing to `master` redeploys both apps.

**Supabase**
1. New project, region Singapore (cannot be changed later).
2. *Connect* → **Session pooler** connection string (port 5432), add `?sslmode=require`. Not the
   direct connection (IPv6 only) and not the transaction pooler on 6543 (psycopg's prepared
   statements fail there).
3. Turn off the Data API (*Project Settings* → *Data API*). This app connects as `postgres` and never
   uses it. If it stays on, the tables (RLS off) can be reached with the project's anon key.

**Railway** (new service from the GitHub repo)
1. *Settings*: Root Directory `backend`, region Singapore. The `Dockerfile` is picked up
   automatically. Railway's config-as-code (`railway.json`) is deprecated and cannot be turned on
   for new services, so set these by hand:
   - *Deploy* → Pre-deploy Command: `alembic upgrade head`
   - *Deploy* → Healthcheck Path: `/api/health`
   - *Source* → Watch Paths: `/backend/**` (frontend-only pushes then skip the backend deploy)
2. Add a **volume** mounted at `/data`.
3. Variables: `DATABASE_URL` (Supabase string), `STORAGE_DIR=/data`, `PUBLIC_URL=https://<vercel domain>`,
   `SECRET_KEY` (new), `COOKIE_SECURE=true`, `BREVO_API_KEY` + `BREVO_SENDER` (not `SMTP_*`:
   Railway blocks outbound SMTP below the Pro plan), `GEMINI_*`, `GOOGLE_*`.
4. *Networking* → generate a domain. That URL is `API_INTERNAL_URL` for the frontend.

Each deploy builds the `Dockerfile`, runs `alembic upgrade head` (pre-deploy), then waits for
`GET /api/health`. Keep one replica: the volume attaches to a single instance.

**First admin**: run from this folder with the production database URL in the environment (it
overrides `.env`). PowerShell: `$env:DATABASE_URL="<supabase url>"; uv run python -m app.cli create-admin`

**Google sign-in**: add `https://<vercel domain>/api/auth/google/callback` as a redirect URI and
publish the OAuth consent screen ("In production"), or only test users can sign in.

## Layout

```
app/
  main.py          FastAPI app, error format, OAuth-state session middleware
  config.py        settings from .env
  db.py            engine + session
  models.py        tables (names follow CONTEXT_SOKONGIN.md §7.3 for the volunteer side)
  schemas.py       request/response bodies, Indonesian validation messages
  security.py      Argon2id password hashing, server-side sessions (HttpOnly cookie)
  email_codes.py   6-digit email codes (HMAC-stored, expiry, attempt limit, resend cool-down)
  mailer.py        Brevo HTTPS API or SMTP sender (prints the email instead when neither is configured)
  notify.py        email notifications (verification, request ready, invitations, password reset)
  ai.py            Gemini JSON calls + embeddings (structured output, backoff retries, fallback model)
  analysis.py      volunteer analysis pipeline: prompts, verbatim-quote check, proficiency, CV import, V4 task embeddings
  derivation.py    help-request pipeline U1–U4: atomic needs, questions, skills with need_refs, roles
  matching.py      Stage D filter, gate, facet scores, weights (subjective / EWM), harmonic mean, explanations
  deps.py          current user + role guards, ApiError {message, field}
  state.py         /me payload and "where does this user go next"
  storage.py       KTP photo validation + re-encoding, stored outside any public folder
  checks.py        automatic NIK/NIB checks shown to the admin
  options.py       every choice list (sectors, provinces, skills, ...), served by GET /api/meta
  cli.py           create-db, create-admin, gemini-check
  routers/         auth, umkm, projects (UMKM requests + recommendations), volunteer, volunteer_ai,
                   opportunities (volunteer side of matching), admin, meta
alembic/           migrations
storage/ktp/       uploaded KTP photos (git-ignored)
```

## Endpoints

| Method & path | Who | What |
|---|---|---|
| `POST /api/auth/register` | anyone | Create a UMKM or volunteer account, starts a session |
| `POST /api/auth/login` / `POST /api/auth/logout` | anyone | Email + password; logout deletes the session row |
| `GET /api/auth/me` | signed in | Account + role state + the page the user belongs on |
| `GET /api/auth/google/start`, `/callback` | anyone | Google OAuth (authorization-code flow, Authlib) |
| `GET /api/auth/email/status`, `POST /email/send`, `POST /email/verify`, `PUT /email` | signed in, unverified | Email code: status + cool-down, resend, verify, fix the address ("Ubah") |
| `GET/POST /api/umkm/verification` | UMKM | Status / submit NIK, NIB, KTP (resubmit after rejection) |
| `GET/PUT /api/umkm/profile` | UMKM | Business profile |
| `GET /api/volunteer/onboarding`, `PUT /basics`, `PUT /items/{type}`, `PUT /skills`, `PUT /goals`, `POST /onboarding/complete` | volunteer | The 6-step onboarding, saved step by step |
| `GET/POST /api/volunteer/analysis` | volunteer | Status / start the profile analysis (runs in the background) |
| `GET /api/volunteer/profile-view` | volunteer | Skills with proficiency and quotes, per-item lenses (screens v-confirm, v-profile, v-preview) |
| `POST /api/volunteer/skills/{id}/feedback` | volunteer | "Benar" / "Tidak tepat" (logged in `skill_feedback`) |
| `POST /api/volunteer/cv` | volunteer | PDF CV -> proposed items (not saved, PDF not stored) |
| `GET /api/admin/verifications`, `GET /{id}`, `GET /{id}/ktp`, `POST /{id}/approve`, `/reject`, `/reset` | admin | Verification queue and decisions (approve / reject email the owner) |
| `POST /api/auth/password/forgot`, `GET/POST /api/auth/password/reset` | anyone | Reset link by email (same answer whether or not the account exists), check link, set new password |
| `GET/POST /api/umkm/projects`, `GET /{id}` | verified UMKM | List / create a help request (AI runs in the background) / detail |
| `POST /api/umkm/projects/{id}/answers`, `/retry`, `PUT /review`, `POST /publish`, `/close` | verified UMKM | Answer questions, retry a failed AI step, U5 corrections, publish, close |
| `GET /api/umkm/projects/{id}/recommendations?role_id=`, `GET /volunteers/{vid}`, `POST /hide` | verified UMKM | Ranked candidates per role + team suggestion, one volunteer's profile with scores, "Tidak cocok" |
| `GET/POST /api/umkm/projects/{id}/invitations` | verified UMKM | Invitation tracker / invite (emails the volunteer) |
| `GET /api/volunteer/opportunities`, `GET /{role_id}`, `POST /{role_id}/interest` | volunteer | Open roles ranked for me, detail (skills needed vs mine, what I gain), "Saya tertarik" |
| `GET /api/volunteer/invitations`, `POST /{id}/accept`, `POST /{id}/decline`, `PUT /api/volunteer/invites-pause` | volunteer | Inbox, accept (shares emails), decline with reason and optional pause, resume |
| `GET /api/meta` | anyone | Choice lists + whether Google is enabled |

## Registration order and email codes

Following the prototype: UMKM = Akun -> Data usaha -> Kode verifikasi; volunteer = Akun -> Kode
verifikasi -> profile. Google sign-ups skip the code (Google already verified the address). Until the
code is entered the account can sign in but is always sent to the code page, and a UMKM's NIK/NIB
submission does not appear in the admin queue. Codes: 6 digits from `secrets`, only an HMAC stored,
valid 10 minutes, 5 wrong tries per code, 60 s resend cool-down, 5 codes per hour.

## Volunteer profile analysis (CONTEXT_SOKONGIN.md section 5)

1. Items come from the onboarding form or the CV import (V1).
2. Each item is sent to Gemini **once** with a system prompt that separates the lenses (§5.3):
   skills used (restricted to the skill table through a JSON-schema enum) with an exact evidence
   quote, tool-agnostic responsibilities in Bahasa Indonesia, and structured context. The item text
   is marked as data, not instructions.
3. Code, not the model, keeps a skill only if its quote literally occurs in the item text (case and
   whitespace normalised) (V2).
4. Proficiency is computed in code (V3, §5.5): `1 - prod(1 - role_weight * 0.5^(age/2))`, lead 0.8,
   contributor 0.5, certificate 0.3, unknown year = 2 years old. Labels: Kuat >= 0.7, Sedang >= 0.4,
   else Dasar. All of these numbers are proposals and **not calibrated** (§11).
5. The volunteer confirms or rejects each skill (V5); every answer is logged in `skill_feedback`.
   Skills marked "Tidak tepat" are hidden from the UMKM preview.
6. Editing items after an analysis marks it stale and offers "Analisis ulang".

7. V4: every tool-agnostic responsibility gets its own row in `item_responsibilities` with a
   `RETRIEVAL_DOCUMENT` embedding. Rows or vectors that are missing (profiles analysed before V4,
   or an embedding call that failed) are filled in the next time matching looks at that volunteer.

## Help requests (CONTEXT_SOKONGIN.md section 4)

1. U0: the owner writes about the business and what should change, picks one-off or ongoing help,
   number of volunteers (1–5), way of working, start and duration. They never pick skills (D3).
2. U1 + U2 (one Gemini call): atomic needs N1, N2, … with the owner's phrase each comes from, and at
   most 3 questions, only when the answer changes the skills (D4). Each option has pros and cons for
   the owner's own conditions ("Saya belum yakin" shows them side by side). Code adds the handover
   need (one-off) or maintenance need (ongoing) (D5).
3. U3 + U4 (one Gemini call, enums = skill table, need codes, context values): skills with
   `need_refs`, must-have / nice-to-have, the lay-language "Karena Anda ingin … → butuh orang yang
   bisa …", roles = number of volunteers (D6) with tool-free tasks (D11), project context and what the
   volunteer gains. Code drops skills without a valid need, flags needs no skill covers, puts every
   skill in exactly one role, makes a role own the handover need, strips need codes the model writes
   into sentences, and logs tool names found in tasks (`projects.raw.lens_warnings`).
4. U5: the owner agrees / unticks skills, changes priority, adds a skill, adjusts hours per role,
   then publishes. `projects.raw.u5` keeps how many AI skills were left unchanged (§4.7 metric).

Tested 2026-11-28 with `gemini-3.5-flash-lite` on the prototype's "Keripik Bu Sari" text: 4 needs
plus the handover need, 1 question (WhatsApp vs own web shop) with pros/cons, 4 skills each with
need refs, 2 roles with tool-free tasks, context `food_beverage / micro / non_technical_owner /
mobile_only, no_budget`.

## Matching (CONTEXT_SOKONGIN.md sections 6–8)

Per role, on every page load (no caching, so new volunteers appear immediately):

| Step | What | Values (all **Proposed**, uncalibrated) |
|---|---|---|
| Stage D | Finished profile, verified email, not paused, speaks Bahasa Indonesia, way of working / same city, hours ≥ 50% of the role's, available in the project window | §7.4 |
| Gate | At least half of the must-have skills have evidence or a claim | see deviation 1 |
| Skill coverage | 0.7 × mean(must) + 0.3 × mean(nice), value = proficiency; a skill only claimed = 0.1; "Tidak tepat" = 0 | §6.3 |
| Responsibility fit | mean over role tasks of the best cosine with the volunteer's tasks, rescaled 0.60 → 0, 0.80 → 1 | see deviation 3 |
| Context fit | best item: same domain, scale (adjacent = 0.5), end user, share of the project's constraints | structured only |
| Availability | min(1, volunteer hours / role hours) | §6.3 |
| S_uv | 0.40 skill + 0.30 responsibility + 0.20 context + 0.10 availability; with ≥ 10 candidates past the gate, averaged 50/50 with EWM (proportion normalisation) | §8.3–8.5 |
| S_vu (goal fit) | skills_to_learn overlap 0.30, domain of interest 0.25, target role ↔ role skills 0.20, motives vs what the role offers 0.25 | §6.3, weights open |
| H | 2·S_uv·S_vu / (S_uv + S_vu) | §8.1 |

Each candidate also gets the reason chain (need → skill → evidence items), gaps (missing must-haves,
noting when one is on their "ingin dipelajari" list, weak evidence, hours short), a label ("Sangat
cocok dua arah", "Mampu, minat rendah", …) and, for 2+ roles, a greedy team suggestion. Every invite,
answer, expiry, hide and interest is logged in `match_events`, and an invitation keeps the scores at
the time of inviting (`invitations.scores`) for later evaluation (§9).

Deviations from CONTEXT_SOKONGIN.md, stated explicitly:

1. **Gate on presence, not strength.** §7.4 gates on proficiency-weighted must-have coverage ≥ 0.5.
   One fresh "lead" item gives proficiency 0.8, so that gate mostly measures recency and the number
   of items. Here the gate counts must-haves that have any evidence or claim; strength still drives
   the skill-coverage score.
2. **No Stage E (hybrid retrieval) yet.** Retrieval narrows thousands of candidates before costly
   scoring; with tens of volunteers every candidate is scored directly. Add it when the pool grows.
3. **Responsibility-fit rescaling.** Measured 2026-11-28 with `gemini-embedding-001` (768 dims,
   RETRIEVAL_QUERY vs RETRIEVAL_DOCUMENT) on Indonesian task pairs: related ≈ 0.76, unrelated
   0.56–0.65. Raw cosine would compress every score into 0.55–0.8, so it is rescaled. Calibrate
   with real pairs.
4. **No Stage G LLM re-rank.** Explanations are built from stored data (need_refs and evidence
   quotes), so they are verifiable and cost no extra calls.
5. **Volunteer-side ranking** (`/opportunities`) uses subjective weights only, so its numbers can
   differ from the owner's view when EWM is active (≥ 10 candidates).

Privacy: only volunteer-written profile text and CVs are sent to Gemini, never NIK/NIB. On the
free tier of the Gemini API, Google may use submitted content to improve its products; check the
"Unpaid Services" section of https://ai.google.dev/gemini-api/terms before using real volunteer data.

## Design notes and sources

- Passwords: Argon2id via `pwdlib` — OWASP Password Storage Cheat Sheet:
  https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
- Sessions: random token in an `HttpOnly`, `SameSite=Lax` cookie, only its SHA-256 stored; logout
  deletes it server-side — OWASP Session Management Cheat Sheet:
  https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html
- KTP upload: size limit, type from file content, random file name, outside the web root, image
  re-encoded (drops EXIF such as GPS) — OWASP File Upload Cheat Sheet:
  https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html
- NIK structure used by the automatic checks (province code, birth date with +40 for women):
  https://id.wikipedia.org/wiki/Nomor_Induk_Kependudukan — Wikipedia, not an official source; the
  checks are advisory only and never block a decision.
- NIK and NIB are stored as plain text, protected by access control (only the owner and admins can
  read them). Encryption at rest is not implemented yet.
- The skill list seeded by the first migration is **provisional** (`skills.is_provisional = true`)
  until the shared taxonomy from CONTEXT_SOKONGIN.md §7.1 is drafted.

- Password reset follows the OWASP Forgot Password Cheat Sheet (same response for unknown emails,
  random single-use token stored hashed, 30-minute expiry, all sessions ended after the change):
  https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html
- Embedding task types (RETRIEVAL_QUERY / RETRIEVAL_DOCUMENT): https://ai.google.dev/gemini-api/docs/embeddings

## Not built yet

WhatsApp verification (replaced by the email code), in-app notifications (all notifications are
email), the workspace after a team is formed (tasks, handover checklist, rating, certificate),
Stage E hybrid retrieval, Stage G LLM re-rank, and the full 40–80 skill taxonomy (the 21 provisional
skills are used on both sides).
