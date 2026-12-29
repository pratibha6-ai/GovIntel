<div align="center">

<img src="docs/hero.png" alt="GovIntel — government procurement competition intelligence" width="100%">

# GovIntel

### Government Procurement Competition Intelligence

**Find out who is winning government contracts in your industry — and how concentrated that market really is.**

Built entirely on **official government APIs**. No sample data, no fabricated records, no invented numbers.

<br>

[![Live Demo](https://img.shields.io/badge/▶_Live_Demo-govintel--zeta.vercel.app-6086FF?style=for-the-badge&labelColor=0A0C1A)](https://govintel-zeta.vercel.app)

<br>

![Next.js](https://img.shields.io/badge/Next.js_15-000000?style=flat-square&logo=next.js&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript_strict-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Recharts](https://img.shields.io/badge/Recharts-22D3EE?style=flat-square)
![Postgres](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Python](https://img.shields.io/badge/Python_ETL-3776AB?style=flat-square&logo=python&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-34D399?style=flat-square)

**Zero configuration required** — no API key, no database, no signup. Clone it and it works.

</div>

---

## The landing page

<div align="center">

<img src="docs/screens/landing-dark.png" alt="GovIntel landing page" width="100%">

</div>

> The landing page does **no data fetching**, so it paints in about a third of a second even when the upstream government APIs are slow. **Get Started** takes you into the dashboard.

---

## The dashboard

<div align="center">

### Dark mode

<img src="docs/screens/overview-dark.png" alt="GovIntel overview dashboard in dark mode" width="100%">

### Light mode

<img src="docs/screens/overview-light.png" alt="GovIntel overview dashboard in light mode" width="100%">

</div>

> Both themes are **designed separately**, not one inverted into the other. The theme follows your operating system on first visit; once you choose, your choice wins.

---

## Inside

<table>
<tr>
<td width="50%" valign="top">

### Vendor Competition Explorer

Rank every recipient, compare 2–5 vendors head to head, and measure concentration with **top-5 / top-10 share and HHI** — each labelled with the slice it was computed over.

<img src="docs/screens/vendors-dark.png" alt="Vendor competition explorer" width="100%">

</td>
<td width="50%" valign="top">

### NAICS Explorer

20 business categories mapped to NAICS codes, live search against the official registry, and your own custom codes. Mappings are **suggestions, never exclusive**.

<img src="docs/screens/naics-light.png" alt="NAICS explorer" width="100%">

</td>
</tr>
<tr>
<td width="50%" valign="top">

### Procurement Records

Every row links back to the original government record. Searchable, sortable, paginated, CSV-exportable.

<img src="docs/screens/records-dark.png" alt="Procurement records table" width="100%">

</td>
<td width="50%" valign="top">

### State Analytics

Federal spend by state plus **seven** live state-portal integrations (TX, NY, WA, DE, NJ, OR, VT) — each figure shown **beside what its money column actually measures**.

<img src="docs/screens/states-light.png" alt="State analytics" width="100%">

</td>
</tr>
</table>

<div align="center">

### Data Sources — honest coverage, not a blank map

<img src="docs/screens/sources-dark.png" alt="Data sources directory" width="90%">

*All 51 jurisdictions are listed with their portal URL and integration status. The 47 without machine-readable data are **labelled unavailable**, never silently shown as zero.*

</div>

---

## Every page

| Page | What it answers |
|------|-----------------|
| **Landing** | What the tool does, at a glance — a static page that paints instantly, with a **Get Started** button into the dashboard |
| **Overview** | 8 KPIs, spending trend, top vendors, agency mix, state map, market-share donut, small-business split |
| **Vendor Competition** | Who wins the work, how concentrated the field is, how two vendors compare |
| **Agency Intelligence** | Which agencies buy your category, and their vendor mix |
| **State Analytics** | Federal spend by state + seven live state portals |
| **Federal Analytics** | Fiscal-year trend, contract types, set-asides, place of performance |
| **NAICS Explorer** | Browse categories, search any code, compare categories head to head |
| **Procurement Records** | The underlying awards, with a link to each official record |
| **Data Sources** | Portal URL, dataset availability, update frequency, integration status for all 51 jurisdictions |
| **Settings** | Theme, cache controls, and the integrity rules the app follows |

---

## Architecture

<div align="center">
<img src="docs/pipeline.png" alt="GovIntel data pipeline" width="100%">
</div>

```
┌──────────────────────────────────────────────────────────────────────┐
│  Browser — Next.js App Router (React 19, Tailwind, Recharts)         │
│  9 pages · dark + light · URL-encoded filter state                   │
└──────────────┬───────────────────────────────────────────────────────┘
               │  /api/*  (same origin — no key ever reaches the client)
┌──────────────▼───────────────────────────────────────────────────────┐
│  Next.js API routes (Node runtime)                                   │
│  overview · vendors · agencies · states · records · naics            │
│  opportunities · sources · export · saved-filters · health           │
│                                                                      │
│  Every response: { data, meta: { source, errors, fromCache, ms } }   │
└──────┬─────────────────────────────────┬─────────────────────────────┘
       │                                 │
┌──────▼────────────┐          ┌─────────▼─────────┐
│ Read-through      │          │ Upstream clients  │
│ cache             │          │ • USAspending.gov │
│ memory → Postgres │          │ • SAM.gov  (opt)  │
│ (Postgres only    │          │ • Socrata states  │
│  when configured) │          │ retry · backoff   │
└───────────────────┘          └─────────┬─────────┘
                                         │
                      ┌──────────────────▼─────────────────┐
                      │  Python + Pandas ETL  (optional)   │
                      │  Extract→Transform→Validate→Load   │
                      │  GitHub Actions, daily 06:15 UTC   │
                      └──────────────────┬─────────────────┘
                                         │
                               ┌─────────▼─────────┐
                               │ Postgres (opt)    │
                               │ Supabase / Neon   │
                               └───────────────────┘
```

> **The database is optional by design.** With no `DATABASE_URL`, the app queries the government APIs live behind an in-memory cache — so it deploys to Vercel with zero credentials. Set `DATABASE_URL` and the same code paths transparently switch to Postgres for caching, saved filters and the ETL warehouse.

---

## Quick start

```bash
git clone <your-repo-url>
cd govintel
npm install
npm run dev
```

Open **http://localhost:3000**. That's it — USAspending.gov is a public API with no key.

```bash
npm run build && npm start     # production build
npx tsc --noEmit               # type check
```

Requires Node.js 18.18+ (20 LTS recommended).

---

## Data sources & coverage

### Federal — complete

| Source | Key | Used for |
|--------|-----|----------|
| [USAspending.gov](https://api.usaspending.gov/) | none | Prime contract awards, obligations by FY, recipient/agency/state aggregation, NAICS reference |
| [SAM.gov Opportunities](https://open.gsa.gov/api/get-opportunities-public-api/) | free, optional | Active solicitations — kept strictly apart from award analysis |

Federal search covers **FY2008 → present** (the API rejects dates before 2007-10-01).

### State — partial, and labelled as such

Of 51 jurisdictions, **4 publish machine-readable procurement data** usable without scraping:

| State | Dataset | What its money column means |
|-------|---------|------------------------------|
| 🟢 **TX** | `data.texas.gov` · `w64c-ndf7` | Purchases via DIR cooperative contracts — actual spend |
| 🟢 **NY** | `data.ny.gov` · `ehig-g5x3` | Amount expended in the fiscal year by public authorities |
| 🟢 **WA** | `data.wa.gov` · `n8q6-4twj` | Vendor-reported sales against statewide master contracts |
| 🟢 **DE** | `data.delaware.gov` · `sifm-293u` | Monthly spend against statewide central contracts |

The other 47 appear in the source directory with their portal URL, marked **not integrated**. Several (AZ, TN, NH, LA) block automated clients entirely — GovIntel links to them and stops there.

> ⚠️ **State totals are not comparable to each other.** Each state measures something different, so every state figure is rendered beside its basis, and state and federal series are never summed.

---

## Data integrity rules

These are enforced in code, not just promised in a readme.

| # | Rule |
|---|------|
| 1 | **Official sources only** — every number traces to a government API |
| 2 | **Never fabricate** — missing data renders as "not reported", never filled in |
| 3 | **Federal ≠ state** — separate series, never summed into one total |
| 4 | **Provenance everywhere** — each panel shows its source and retrieval time |
| 5 | **Ceiling ≠ spending** — `Award Amount` is an award-lifetime total and is never summed to measure spend in a window |
| 6 | **No double counting** — transaction-level and award-level aggregations are never mixed |
| 7 | **Vendor identity normalised** — suffix/punctuation variants collapse before ranking, and the UI says so |
| 8 | **Primes vs subcontractors** — only prime awards are analysed by default |
| 9 | **No inferred recompetes** — an expiring contract is not an upcoming opportunity |
| 10 | **Market share is relative** — every share and HHI is labelled *"relative to the selected dataset and filters"* |

---

## SAM.gov setup *(optional)*

Without a key, opportunity features show a clear **"SAM.gov not configured"** panel — never placeholder rows.

1. Register at **https://api.data.gov/signup/** — free, the key arrives by email in about a minute
2. Sign in at **https://sam.gov/**
3. Profile menu → **Account Details**
4. Scroll to **API Key** → **Generate/Link**, paste the api.data.gov key
5. Add it:
   - Local → `SAM_API_KEY=your_key` in `.env.local`
   - Vercel → **Project → Settings → Environment Variables**, then redeploy

Free tier allows 1,000 requests/hour. The key is read server-side only and never reaches the browser.

---

## Database setup *(optional)*

Only needed for persistent caching, server-side saved filters, or the ETL warehouse.

```bash
# 1. Create a free Postgres at supabase.com or neon.tech
# 2. Apply the migrations (both are idempotent)
psql "$DATABASE_URL" -f db/migrations/001_init.sql
psql "$DATABASE_URL" -f db/migrations/002_seed_sources.sql
```

**Tables:** `naics_categories`, `naics_codes`, `vendors`, `agencies`, `awards`, `procurement_sources`, `users_saved_filters`, plus `api_cache` and `etl_runs`. Indexed on NAICS, vendor, agency, state, dates and fiscal year, with trigram indexes for fuzzy name search.

Duplicate protection is a unique index on `(source, award_id, coalesce(source_record_id,''))`. State rows — which are transaction-level and often share a contract number — get a deterministic row hash as `source_record_id`, so individual purchases survive while re-runs stay idempotent.

> TLS is negotiated from the connection string: hosted providers get it, localhost and unix sockets don't. Forcing it everywhere silently breaks local development.

---

## Python ETL

```bash
pip install -r etl/requirements.txt

# Federal — no database needed, writes CSV
python etl/etl_usaspending.py --naics 541511,561320 --fy-start 2025 --fy-end 2026 --dry-run

# Federal → Postgres
DATABASE_URL="postgres://…" python etl/etl_usaspending.py --naics 541511 --fy-start 2026 --fy-end 2026

# State portals
DATABASE_URL="postgres://…" python etl/etl_state_socrata.py --states TX,NY,WA,DE --fy-start 2024 --fy-end 2026
```

**Extract → Transform → Validate → Load → Report**

- **Targeted queries only** — always scoped by NAICS / fiscal year / state. Never a bulk download of USAspending.
- **Pagination** via `--max-pages`; hitting the cap flags the run `incomplete = true`
- **Rate limits** handled with exponential backoff honouring `Retry-After`
- **Validation** drops ID-less rows, de-duplicates, nulls impossible date ranges, reports null counts
- **Idempotent loads** — re-running changes nothing
- **Every run logged** to `etl_runs` (fetched / loaded / duplicates / pages / incomplete / error)

| Flag | Default | Meaning |
|------|---------|---------|
| `--naics` | `561320,561311` | Comma-separated codes |
| `--fy-start` / `--fy-end` | current FY | Fiscal-year window |
| `--states` | — | Place-of-performance filter (federal) / portals to pull (state) |
| `--max-pages` | `10` | Page cap; sets `incomplete` when reached |
| `--dry-run` | off | CSV only, no database |

---

## Scheduled refresh

`.github/workflows/refresh-data.yml` runs daily at **06:15 UTC**, plus on demand. Add `DATABASE_URL` under **Settings → Secrets and variables → Actions**.

GitHub Actions is used deliberately instead of Vercel Cron — cron and long functions are constrained on Vercel's Hobby plan, while Actions is free for public repos. A failing state portal cannot fail the federal job.

---

## Deploy to Vercel

```bash
npm i -g vercel
vercel --prod
```

Or import the repo at **https://vercel.com/new** — the Next.js preset is detected automatically and **no environment variables are required**.

> If your Vercel team enables SSO/Deployment Protection, deployment URLs ask visitors to log in. To make the site public: **Project → Settings → Deployment Protection → Vercel Authentication → Disabled**.

---

## Environment variables

| Variable | Required | Default | Purpose |
|----------|----------|---------|---------|
| `USASPENDING_API_BASE` | no | `https://api.usaspending.gov/api/v2` | Federal API base |
| `SAM_API_KEY` | no | — | Enables SAM.gov opportunities |
| `DATABASE_URL` | no | — | Postgres for cache / filters / ETL |
| `DB_CACHE_ENABLED` | no | `true` | Use Postgres as the cache tier |
| `SOCRATA_APP_TOKEN` | no | — | Raises state-portal rate limits |
| `CACHE_TTL_SECONDS` | no | `1800` | Cache lifetime |
| `UPSTREAM_TIMEOUT_MS` | no | `25000` | Upstream request timeout |

All secrets are read server-side only. Nothing sensitive reaches the browser.

---

## Project layout

```
govintel/
├── src/app/              # 9 pages + 11 API routes (App Router)
├── src/components/       # UI kit, charts, filter bar, map, data table
├── src/lib/              # usaspending · sam · state-connectors · states
│                         # naics-catalog · analytics · cache · db · http
├── db/migrations/        # 001_init.sql · 002_seed_sources.sql
├── etl/                  # etl_usaspending.py · etl_state_socrata.py · common.py
├── .github/workflows/    # refresh-data.yml  (daily)
├── docs/                 # hero art + screenshots
└── scripts/              # push-to-github.sh
```

---

## Design system

<div align="center">
<img src="docs/screens/mobile-dark.png" alt="GovIntel on mobile" width="300">
</div>

- **Two designed themes** — deep indigo console vs. cool paper; light mode uses blue-tinted shadows, because neutral grey reads as dirt on white
- **Layered depth** — a tight contact shadow plus a soft ambient one, with a lit top edge
- **Performance-aware** — only `transform` and `box-shadow` animate, so hover stays on the GPU compositor; no looping animations; `prefers-reduced-motion` disables the lift entirely
- **Colour with meaning** — each KPI owns a hue via a single `--tint` token driving its aura, icon and value together
- **Accessible** — 32px+ controls, visible focus rings, labelled theme toggle, responsive to 390px

---

## Known limitations

- **State coverage is 4 of 51** — a reflection of what states publish, not a shortcut. The gap is visible on the Data Sources page.
- **Federal search starts at FY2008** — earlier data needs USAspending's bulk download
- **Prime awards only** — subawards are a separate endpoint and are not mixed in
- **Market share is dataset-relative** — computed over the filtered slice, not the whole addressable market
- **Vendor normalisation is heuristic** — it collapses spelling variants but won't know two subsidiaries share a parent
- **Free-tier ceilings** — USAspending is unauthenticated but rate-limited; SAM.gov allows 1,000 req/hour; Socrata throttles by IP without a token; serverless cold starts add a few seconds to the first load
- **Opportunities are not awards** — solicitations are shown separately and never folded into spending analytics

---

<div align="center">

### License

MIT — government data retrieved through this tool remains in the public domain.

**Verify figures against the primary source before relying on them for a bid or legal decision.**

<br>

[![Live Demo](https://img.shields.io/badge/▶_Try_it_live-govintel--zeta.vercel.app-6086FF?style=for-the-badge&labelColor=0A0C1A)](https://govintel-zeta.vercel.app)

</div>
