# Sokongin — Frontend

Next.js (App Router) + TypeScript + CSS Modules. No UI framework; brand tokens live in `src/app/globals.css`.

## Requirements

- Node.js **20.9 or newer** (LTS recommended: https://nodejs.org/en/download)

## Run locally

The landing page works on its own. Login, registration and the dashboards need the FastAPI backend
running (see `../backend/README.md`); Next.js forwards every `/api/*` request to it.

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:3000. The backend address defaults to `http://127.0.0.1:8010`; override it with
`API_INTERNAL_URL` in `.env.local` (see `.env.example`).

Other scripts:

| Script | What it does |
|---|---|
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run typecheck` | TypeScript check without emitting files |

## Structure

```
src/
  app/
    layout.tsx          Root layout: Plus Jakarta Sans (next/font), metadata, lang="id"
    page.tsx            Landing page (assembles the sections below)
    not-found.tsx       Branded 404 (also used for pages that do not exist yet)
    error.tsx           Shown when the API cannot be reached
    globals.css         Brand tokens (colours from the brand board) + base styles
    icon.png            Favicon (logo mark)
    login/              Sign in (email/password, Google)
    register/           Step 1: pick role + account; register/data-usaha: step 2 for UMKM (NIK, NIB, KTP)
    umkm/               Business owner: dashboard, terkirim, status, profil, data-usaha (fix after
                        rejection), permintaan + proyek (locked until verified)
    relawan/            Volunteer: dashboard, onboarding (6 steps, saved per step)
    admin/              Verification queue, verifikasi/[id] detail with approve / reject / reset
  components/
    brand/Logo.tsx      Full logo (PNG cut from the brand board)
    ui/                 Button (pill + arrow), Icon (inline outline icons), Sparkle, Steps
    landing/            SiteHeader, Hero, MatchPreview, HowItWorks, Values, Faq, ClosingCta, SiteFooter
    auth/               AuthShell (single centred column), GoogleButton, Google notice messages
    app/                AppHeader + role shells, Card/Banner/Pill/Timeline/... building blocks
    forms/              Field, inputs, NIK/NIB digit input, KTP upload, chips, choice cards
    umkm/               LegalForm (NIK/NIB/KTP), LockedFeature
  lib/
    api.ts              Browser calls to /api (errors carry {message, field})
    server.ts           Server-side calls with the session cookie + page guards (requireRole, ...)
    types.ts, format.ts
  content/
    landing.ts          All landing copy in one place (taken from prototype.html)
public/brand/           logo-full.png, logo-mark.png, logo-wordmark.png, illustration-help.png
```

Auth checks run in each page (`requireRole` / `requireUmkm` in `lib/server.ts`), not in layouts,
because layouts do not re-render on client navigation (Next.js authentication guide). The real
authorization is enforced again by the API on every request.

## Brand

| Token | Hex | Use |
|---|---|---|
| Primary Teal | `#0F6B63` | Buttons, headings ink, UMKM side, values band |
| Secondary Teal | `#2E9B8F` | Meters, decorative |
| Accent Yellow | `#F4B740` | Sparkles, focus ring, highlights |
| Support Terracotta | `#E07A5F` | Volunteer side |
| Soft Mint | `#E0F2EA` | Panels, chips, closing band |
| Background Cream | `#FAF9F5` | Page ground |

Font: Plus Jakarta Sans (400–800).

> The logo and illustration PNGs were cut from `color.jpeg` (the brand board). Replace them with the
> original vector/high-resolution files from the designer when available; the file names can stay the same.
