# GovIntel — Government Procurement Competition Intelligence

A procurement analytics platform that answers *"who is winning government contracts in my
industry, and how concentrated is that market?"* using **real data from official government
APIs**. No sample data, no fabricated records.

Federal award data comes from **USAspending.gov**; state data comes from the open-data portals
that states actually publish. Where a state publishes nothing machine-readable, GovIntel says so
rather than inventing numbers.

**Live:** <https://govintel-zeta.vercel.app>

![Stack](https://img.shields.io/badge/Next.js-15-black) ![TS](https://img.shields.io/badge/TypeScript-strict-blue) ![License](https://img.shields.io/badge/license-MIT-green)

---

## Table of contents

1. [What it does](#what-it-does)
2. [Quick start](#quick-start)
3. [Architecture](#architecture)
4. [Data sources & coverage](#data-sources--coverage)
5. [Data integrity rules](#data-integrity-rules)
6. [SAM.gov setup (optional)](#samgov-setup-optional)
7. [Database setup (optional)](#database-setup-optional)
8. [Python ETL](#python-etl)
9. [Scheduled refresh](#scheduled-refresh)
10. [Deploy to Vercel](#deploy-to-vercel)
11. [Environment variables](#environment-variables)
12. [Project layout](#project-layout)
13. [Known limitations](#known-limitations)

---

## What it does

| Page | Purpose |
|------|---------|
| **Overview** | 8 KPIs, spending trend, top vendors, agency distribution, state map, market-share donut, small-business participation |
| **Vendor Competition** | Vendor league table, 2–5 vendor side-by-side comparison, concentration analysis (top-5/top-10 share, HHI with DOJ-style labels) |
| **Agency Intelligence** | Which agencies buy your category, their vendor mix and concentration |
| **State Analytics** | Federal spend by state + live state-portal integrations, each labelled with what its money column actually measures |
| **Federal Analytics** | Fiscal-year trend, contract types, set-aside breakdown, place-of-performance |
| **NAICS Explorer** | Browse 20 business categories → NAICS codes, compare categories head-to-head, search any code |
| **Procurement Records** | Searchable, sortable, paginated award table with CSV export and a link to the original record on USAspending |
| **Data Sources** | All 51 jurisdictions: portal URL, dataset availability, update frequency, integration status |
| **Settings** | Theme, cache controls, and the integrity rules the app follows |

**Category → NAICS mapping is dynamic.** Pick from 20 business categories (IT, construction,
healthcare, logistics, security, janitorial, engineering, …, plus *Other / Custom*), add
individual NAICS codes by search, or type your own. Mappings are **suggestions, not exclusive** —
a construction firm can add a code the catalogue never associated with construction.

---

## Quick start

```bash
git clone <your-repo-url>
cd govintel
npm install
npm run dev
```

Open <http://localhost:3000>. **No API keys, no database, no configuration required** — the
federal dataset is a public API. Everything optional is genuinely optional.

```bash
npm run build && npm start     # production build
npx tsc --noEmit               # type check
```

Requires Node.js 18.18+ (20 LTS recommended).

---

## Architecture

```
┌────────────────────────────────────────────────────────────────────┐
│  Browser — Next.js App Router (React 19, Tailwind, Recharts)       │
│  Dark "terminal" UI · 9 pages · URL-encoded filter state           │
└───────────────┬────────────────────────────────────────────────────┘
                │  /api/* (same origin — no keys ever reach the client)
┌───────────────▼────────────────────────────────────────────────────┐
│  Next.js API routes (Node runtime)                                 │
│  overview · vendors · agencies · states · records · naics          │
│  opportunities · sources · export · saved-filters · health         │
│                                                                    │
│  Every response: { data, meta: { sources, errors, cached, ms } }   │
└───────┬───────────────────────────────┬────────────────────────────┘
        │                               │
┌───────▼─────────┐            ┌────────▼──────────┐
│ Read-through    │            │ Upstream clients  │
│ cache           │            │ • USAspending.gov │
│ memory → Postgres│           │ • SAM.gov (opt)   │
│ (Postgres only  │            │ • Socrata states  │
│  when DB is set)│            │ retry · backoff   │
└─────────────────┘            └────────┬──────────┘
                                        │
                      ┌─────────────────▼─────────────────┐
                      │  Python + Pandas ETL (optional)   │
                      │  Extract→Transform→Validate→Load  │
                      │  GitHub Actions, daily            │
                      └─────────────────┬─────────────────┘
                                        │
                              ┌─────────▼─────────┐
                              │ Postgres (opt)    │
                              │ Supabase / Neon   │
                              └───────────────────┘
```

**The database is optional by design.** With no `DATABASE_URL`, the app queries the government
APIs live behind an in-memory cache — so it deploys to Vercel with zero credentials. Set
`DATABASE_URL` and the same code paths transparently use Postgres for caching, saved filters,
and the ETL warehouse.

---

## Data sources & coverage

### Federal — complete

| Source | Key | What is used |
|--------|-----|--------------|
| [USAspending.gov API](https://api.usaspending.gov/) | none | Prime contract awards, obligations by FY, recipient/agency/state aggregations, NAICS reference |
| [SAM.gov Opportunities](https://open.gsa.gov/api/get-opportunities-public-api/) | free, optional | Active solicitations — kept strictly separate from award analysis |

Federal search covers **FY2008 → present** (the API's search endpoints reject dates before
2007-10-01).

### State — partial, and labelled as such

Of 51 jurisdictions (50 states + DC), **4 publish machine-readable procurement data** usable
without scraping:

| State | Dataset | What the money column means |
|-------|---------|------------------------------|
| **TX** | `data.texas.gov` `w64c-ndf7` | Purchases through DIR cooperative contracts — actual spend |
| **NY** | `data.ny.gov` `ehig-g5x3` | Amount expended in the fiscal year by public authorities |
| **WA** | `data.wa.gov` `n8q6-4twj` | Vendor-reported sales against statewide master contracts |
| **DE** | `data.delaware.gov` `sifm-293u` | Monthly spend against statewide central contracts |

The other 47 are recorded in the source directory with their portal URL and marked
**not integrated** — visible on the Data Sources page, never silently treated as zero. Several
states (AZ, TN, NH, LA) block automated clients entirely; GovIntel links to them and stops there.

> **State totals are not comparable to each other.** Each state measures something different, so
> every state figure is rendered beside its basis, and state and federal series are never summed.

---

## Data integrity rules

These are enforced in code, not just documented:

1. **Official sources only.** Every number traces to a government API.
2. **Never fabricate.** Missing data renders as "not reported" or "unavailable".
3. **Federal ≠ state.** Separate series, never summed into one total.
4. **Provenance on every panel.** Each analytic shows its source and as-of time.
5. **Ceiling ≠ spending.** `Award Amount` is an award-lifetime total; it is never summed to measure spend inside a date window.
6. **No double counting.** Transaction-level and award-level aggregations are never mixed.
7. **Vendor identity normalised.** Suffix/punctuation variants collapse before ranking — and the UI says so.
8. **Primes vs subcontractors.** Only prime awards are analysed by default.
9. **No inferred recompetes.** An expiring contract is not reported as an upcoming opportunity.
10. **Market share is relative.** Every share/HHI figure is labelled *"relative to the selected dataset and filters"* — not the true total addressable market.

---

## SAM.gov setup (optional)

Without a key, opportunity features show a clear **"SAM.gov not configured"** panel — never
placeholder rows. To enable them:

1. Go to **<https://api.data.gov/signup/>** and register (name + email). The key is free and arrives by email within a minute.
2. Sign in at **<https://sam.gov/>** (create a free personal account if needed).
3. Open your profile menu → **Account Details**.
4. Scroll to **API Key** and choose **Generate/Link** — pasting the api.data.gov key here authorises it for the Opportunities API.
5. Add it to the app:
   - Local: put `SAM_API_KEY=your_key` in `.env.local`
   - Vercel: **Project → Settings → Environment Variables → Add** `SAM_API_KEY`, then redeploy.

Rate limit: 1,000 requests/hour on the free tier. The key is read server-side only and never
reaches the browser.

---

## Database setup (optional)

Only needed for persistent caching, server-side saved filters, or the ETL warehouse.

1. Create a free Postgres database — [Supabase](https://supabase.com/) or [Neon](https://neon.tech/).
2. Copy the connection string (Supabase: use the **pooled/transaction** string for serverless).
3. Apply the migrations:

```bash
psql "$DATABASE_URL" -f db/migrations/001_init.sql
psql "$DATABASE_URL" -f db/migrations/002_seed_sources.sql
```

4. Set `DATABASE_URL` locally and/or in Vercel.

**Schema** (`db/migrations/001_init.sql`) — `naics_categories`, `naics_codes`, `vendors`,
`agencies`, `awards`, `procurement_sources`, `users_saved_filters`, plus `api_cache` and
`etl_runs`. Indexed on NAICS, vendor, agency, state, dates and fiscal year, with trigram indexes
for fuzzy name/description search. Both migrations are idempotent.

Duplicate protection is a unique index on `(source, award_id, coalesce(source_record_id,''))`.
State rows — which are transaction-level and often share a contract number — receive a
deterministic row hash as `source_record_id`, so individual purchases are preserved while
re-runs stay idempotent.

---

## Python ETL

```bash
pip install -r etl/requirements.txt

# Federal, no database needed — writes CSV
python etl/etl_usaspending.py --naics 541511,561320 --fy-start 2025 --fy-end 2026 --dry-run

# Federal, into Postgres
DATABASE_URL="postgres://…" python etl/etl_usaspending.py --naics 541511 --fy-start 2026 --fy-end 2026

# States
DATABASE_URL="postgres://…" python etl/etl_state_socrata.py --states TX,NY,WA,DE --fy-start 2024 --fy-end 2026
```

Pipeline: **Extract → Transform → Validate → Load → Report.**

- **Targeted queries only.** Always scoped by NAICS/fiscal year/state — never a bulk download of USAspending.
- **Pagination** with `--max-pages`; hitting the cap flags the run `incomplete = true`.
- **Rate limiting** handled with exponential backoff that honours `Retry-After`.
- **Validation** drops ID-less rows, de-duplicates, nulls impossible date ranges, and reports null counts.
- **Idempotent loads** via upserts — re-running changes nothing.
- **Every run is logged** to `etl_runs` (fetched/loaded/duplicates/pages/incomplete/error), so partial data is never presented as complete.

| Flag | Default | Meaning |
|------|---------|---------|
| `--naics` | `561320,561311` | Comma-separated codes |
| `--fy-start` / `--fy-end` | current FY | Fiscal-year window |
| `--states` | — | Place-of-performance filter (federal) / portals to pull (state) |
| `--max-pages` | `10` | Page cap; sets `incomplete` when hit |
| `--dry-run` | off | CSV only, no database |

---

## Scheduled refresh

`.github/workflows/refresh-data.yml` runs daily at 06:15 UTC (and on demand via
**workflow_dispatch**). Add `DATABASE_URL` under **Settings → Secrets and variables → Actions**.

GitHub Actions is used deliberately instead of Vercel Cron — cron and long-running functions are
constrained on Vercel's Hobby plan, while Actions is free for public repos. A failing state
portal cannot fail the federal job.

---

## Deploy to Vercel

### From the dashboard

1. Push this repo to GitHub (`./scripts/push-to-github.sh <username>`).
2. Go to <https://vercel.com/new> and import it.
3. Framework preset **Next.js** is detected automatically — no build settings to change.
4. Optionally add `SAM_API_KEY` / `DATABASE_URL` under **Environment Variables**.
5. **Deploy.**

### From the CLI

```bash
npm i -g vercel
vercel          # preview
vercel --prod   # production
```

No environment variables are required for a working deployment.

> **Note on team SSO:** if your Vercel team enables SSO/Deployment Protection, preview and
> production URLs ask visitors to log in. To make the site public: **Project → Settings →
> Deployment Protection → Vercel Authentication → Disabled**.

---

## Environment variables

| Variable | Required | Default | Purpose |
|----------|----------|---------|---------|
| `USASPENDING_API_BASE` | no | `https://api.usaspending.gov/api/v2` | Federal API base |
| `SAM_API_KEY` | no | — | Enables SAM.gov opportunities |
| `DATABASE_URL` | no | — | Postgres for cache/filters/ETL |
| `DB_CACHE_ENABLED` | no | `true` | Use Postgres as the cache tier |
| `SOCRATA_APP_TOKEN` | no | — | Raises state-portal rate limits |
| `CACHE_TTL_SECONDS` | no | `1800` | Cache lifetime |
| `UPSTREAM_TIMEOUT_MS` | no | `25000` | Upstream request timeout |

Secrets are read server-side only. Nothing sensitive is exposed to the browser.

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
├── .github/workflows/    # refresh-data.yml (daily)
└── scripts/              # push-to-github.sh
```

---

## Known limitations

- **State coverage is 4 of 51** — a reflection of what states publish, not a shortcut. The gap is visible on the Data Sources page.
- **Federal search starts at FY2008.** Earlier data requires USAspending's bulk download.
- **Prime awards only.** Subaward analysis is a separate endpoint and is not mixed in.
- **Market share is dataset-relative** — shares are computed over the filtered slice, not the entire addressable market.
- **Vendor normalisation is heuristic.** It collapses suffix/punctuation variants but will not detect that two differently-named subsidiaries share a parent.
- **Free-tier ceilings:** USAspending is unauthenticated but rate-limited; SAM.gov allows 1,000 req/hour; Socrata throttles by IP without a token; Vercel Hobby has a 10s function timeout, so very broad queries are capped and paginated.
- **Opportunities are not awards.** Active solicitations are displayed separately and never folded into spending analytics.

---

## License

MIT — government data retrieved through this tool remains in the public domain. Verify figures
against the primary source before relying on them for bid or legal decisions.
