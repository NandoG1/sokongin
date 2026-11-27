# Sokongin — Frontend

Next.js (App Router) + TypeScript + CSS Modules. No UI framework; brand tokens live in `src/app/globals.css`.

## Requirements

- Node.js **20.9 or newer** (LTS recommended: https://nodejs.org/en/download)

## Run locally

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:3000.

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
    not-found.tsx       Branded 404 (login/register pages are not built yet)
    globals.css         Brand tokens (colours from the brand board) + base styles
    icon.png            Favicon (logo mark)
  components/
    brand/Logo.tsx      Full logo (PNG cut from the brand board)
    ui/                 Button (pill + arrow), Icon (inline outline icons), Sparkle
    landing/            SiteHeader, Hero, MatchPreview, HowItWorks, Values, Faq, ClosingCta, SiteFooter
  content/
    landing.ts          All landing copy in one place (taken from prototype.html)
public/brand/           logo-full.png, logo-mark.png, logo-wordmark.png, illustration-help.png
```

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
