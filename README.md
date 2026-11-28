# Sokongin

AI-based skill matching between UMKM (Indonesian micro/small businesses) and tech volunteers.
STACK 2026 hackathon (GDGoC ITB). Design baseline: `CONTEXT_SOKONGIN.md`; clickable flow: `prototype.html`.

| Folder | What |
|---|---|
| `frontend/` | Next.js 16 web app: landing, login/registration, UMKM / volunteer / admin pages |
| `backend/` | FastAPI + PostgreSQL API: accounts, UMKM verification, volunteer profiles, help requests, matching, invitations, email notifications |

## Run everything locally

1. **Backend** (first time: see `backend/README.md` for `.env`, database and admin setup)

   ```bash
   cd backend
   uv run uvicorn app.main:app --reload --reload-dir app --port 8010
   ```

2. **Frontend**, in a second terminal

   ```bash
   cd frontend
   npm run dev
   ```

3. Open http://localhost:3000

## What works today

- Registration as UMKM (account → NIK, NIB, KTP photo → email code) or volunteer (account → email
  code → 6-step profile), email/password with a 6-digit email code, or Google. All data is stored in
  PostgreSQL as it is entered.
- UMKM dashboard in three states (waiting, rejected with reason, verified), business profile,
  verification status, fixing and resending data after a rejection.
- Volunteer dashboard and onboarding (availability, experience, portfolio & certificates, skills,
  goals & motives), saved step by step, with CV import and a Gemini profile analysis: skills with
  verbatim evidence quotes, proficiency, confirmation, profile tabs and the "as a UMKM sees it" preview.
- Admin queue with counts, filters and search; submission detail with KTP photo, automatic checks,
  two required manual checks, approve / reject with reason / undo, and full history.
- Help requests (verified UMKM): the owner describes the problem in their own words; Gemini splits it
  into atomic needs, asks at most 3 questions when the answer changes the skills, derives skills with
  `need_refs`, splits the work into roles with tool-free tasks; the owner checks and corrects, then
  publishes.
- Matching per role: hard filters, must-have gate, five facet scores, two-way score (harmonic mean of
  "can do it" and "wants it"), the reason chain need → skill → evidence, gaps and a team suggestion.
  Invitations with a 5-day deadline; volunteers browse matching projects, signal interest, accept or
  decline (with an optional pause). Emails are shared only after acceptance.
- Email notifications (verification result, request ready, invitation, acceptance, decline, interest,
  password reset), password reset, and the Tentang / Privasi / Syarat / Kontak pages.

Not built yet: the shared workspace after a team is formed (tasks, handover checklist, rating,
certificate), in-app notifications, Gemini re-ranking of the top candidates (Stage G) and hybrid
retrieval (Stage E). See `backend/README.md` for the matching details and the deviations from the
design baseline.
