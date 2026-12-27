# StampKit — Digital QR & Printable Loyalty Cards

Full-stack **Next.js (App Router, TypeScript, Tailwind CSS)** platform for creating, printing, and scanning loyalty cards for any local business.

## Features

- **12 Industry Templates** — Stamp cards, Spend-based **Points cards**, and Prepaid **Punch passes** across café, bakery, salon, barber, gym, car wash, food, pets, retail, and boba.
- **Card Studio Pro (`/builder`)** — Live split-screen editor with 4 typography styles (`Modern`, `Editorial` serif, `Bold`, `Mono`), logo upload, palettes, patterns, **Trim & Safe-Zone Guides**, **Undo / Redo** (`Ctrl+Z` / `Ctrl+Shift+Z`), and **auto-save drafts**.
- **Print Studio (`/dashboard/[id]/print`)** — 300 DPI client-side exports:
  - **Unique-QR Batch Sheets** (`A4` 8-up / `US Letter` 10-up) where every printed card gets its own serial code & `/card/[token]` QR with duplex-mirrored backs + CSV export.
  - **Standard Sheets** (same sign-up QR on every card).
  - **Counter QR Posters & Folded Table Tents** (`A4`, `A5`, `Table Tent`).
  - **Single Card PNG & PDF** (`3.5" × 2"`, `1050 × 600 px`).
- **Digital Pass & PWA (`/join/[slug]`, `/card/[token]`)** — No app download required. Customers scan, claim pre-printed cards (preserving any stamps already scanned!), auto-sync stamps every 4s, and install straight to their phone home screen.
- **Staff QR Scanner (`/dashboard/[id]/scan`)** — Camera QR scanning (`jsqr`), short-code lookup, quick-select member list, optional 4-digit staff PIN, adaptive stamp/points/session controls, and one-tap redeem/renew.
- **Analytics & CSV Export (`/dashboard/[id]`)** — 14-day stacked activity chart, repeat member rate, average progress to reward, printed batch claim rate, inline `+1`/`Redeem`/`Renew` buttons, and filtered CSV export.
- **Merchant Accounts (`/login`)** — Scrypt password hashing, HMAC-SHA256 signed `HttpOnly` session cookies, isolated private merchant dashboards, plus a 1-click **Demo Merchant** login (`demo@stampkit.app` / `stampkit123`).

## Quick Start (Local)

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Data persists automatically in `.data/stampkit-db.json` with zero database setup.

## Key Routes

| Route | Purpose |
| --- | --- |
| `/` | Landing page with interactive card showcase |
| `/templates` | Filterable gallery of 12 templates |
| `/builder` | Card Studio Pro (stamp, points, punch pass) |
| `/login` | Merchant sign in / sign up + 1-click demo login |
| `/dashboard` | Your isolated loyalty programs (plus public demo shops) |
| `/dashboard/[id]` | Program hub, 14-day analytics, inline stamping & CSV export |
| `/dashboard/[id]/print` | Unique-QR batch generator, sheets, posters & single PNG/PDF |
| `/dashboard/[id]/scan` | Staff QR camera scanner & PIN-protected stamping |
| `/join/[slug]` | Customer digital sign-up page |
| `/card/[token]` | Customer digital pass with claim flow & PWA prompt |

## Deploy to Production (Vercel)

1. Push this repo to GitHub / GitLab / Bitbucket and import it into [Vercel](https://vercel.com/new).
2. Set environment variables in Vercel Project Settings (see `.env.example`):
   - `AUTH_SECRET` — strong random string (`openssl rand -hex 32`)
   - `NEXT_PUBLIC_APP_URL` — your production domain (so printed QR codes encode it)
   - `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN` — free [Upstash Redis](https://upstash.com/) DB for permanent cloud persistence across serverless cold starts
3. Deploy — no build command changes needed!
