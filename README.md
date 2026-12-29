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

## The problem

The United States government publishes **every contract it awards**. Who won it, which agency bought it, how much it was worth, what it was for. It is all public, and it is all free.

It is also close to unusable.

USAspending.gov holds tens of millions of records behind a paginated JSON API with no aggregation helpers worth the name. Each state that publishes procurement data invents its own schema, its own column names, and its own meaning for the word "amount". Answering a question as ordinary as *"who are my competitors and how much are they winning?"* means writing code, reading API documentation, and knowing in advance which numbers are safe to add together.

Most people who need that answer are not going to do that. So they either pay thousands a year for a commercial platform, or they guess.

**GovIntel is the layer in between.** Pick an industry from a dropdown, and it assembles the competitive picture for you — from the same public APIs, in a few seconds, for free.

---

## What it answers

| Question | Where |
|---|---|
| Who are the biggest winners in my category, and what share do they hold? | Vendor Competition |
| Is this market wide open or locked up by a handful of incumbents? | Vendor Competition — HHI + top-5/top-10 concentration |
| Which agencies actually buy what I sell? | Agency Intelligence |
| How much of this spend is reserved for small business? | Overview — set-aside split |
| Is the money growing or shrinking year over year? | Overview — fiscal-year trend |
| Where in the country is the work? | State Analytics — activity map |
| What exactly did a competitor win, and when does it end? | Procurement Records |
| Which NAICS codes should I even be looking at? | NAICS Explorer |

---

## Who it helps

**Small businesses and startups selling to government.** The hardest part of bidding is knowing whether you stand a chance. If one incumbent holds 60% of a category, that is worth knowing before you spend three weeks on a proposal. If the category is fragmented across forty vendors with no one above 5%, that is worth knowing too — it means there is room.

**Researchers, journalists and civic watchdogs.** Concentration metrics, set-aside shares, and agency-level spending are the raw material of accountability reporting. Every figure here links back to its official record, so a claim can be checked.

**Students and analysts learning the domain.** Procurement data is full of traps — award ceilings that look like spending, state totals that measure different things, "market share" quoted without saying share *of what*. GovIntel labels each of those rather than hiding them, so it doubles as a worked example of handling messy public data honestly.

**Developers.** It is a complete, deployable reference for consuming awkward government APIs: retries with backoff, stale-while-revalidate caching, graceful partial failure, and a typed connector interface that makes adding a new state portal a single file.

> **What it is not:** a bid-writing tool, a CRM, or a source of legal truth. It is a fast way to understand a market before you commit time to it. Verify anything consequential against the primary source — every figure links to it.

---

## The landing page

<div align="center">

<img src="docs/screens/landing-dark.png" alt="GovIntel landing page" width="100%">

</div>

> The landing page fetches **no data**, so it paints in about **0.3 seconds** even when the upstream government APIs are slow. **Get Started** takes you into the dashboard.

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

## Real output

Everything below is **actual output from a live run**, not a mock-up. Filter: *IT Staffing & Staff Augmentation* (NAICS 561320, 561311, 561330), FY2024–FY2026, federal.

### Headline figures

| Metric | Value |
|---|---|
| Total awards | **12,042** |
| Total obligations | **$2,836.1M** |
| Awarding agencies | **53** |
| Average award | **$235,519** |
| Small-business set-aside | **$544.6M** · 19.2% of spend |
| Largest vendor | **Loyal Source Government Services** · 17.4% |

### Market concentration

```
HHI                    400   →  "Unconcentrated"
Top 1 vendor share    17.4%
Top 5 vendor share    29.3%
Top 10 vendor share   38.5%
Computed over the top 300 vendors in the filtered slice
```

A Herfindahl–Hirschman Index of 400 sits well below the 1,500 threshold the DOJ treats as the start of moderate concentration — so despite one vendor holding 17%, this market is genuinely competitive. **That is the kind of conclusion the tool exists to support.**

### Top vendors

| # | Vendor | Obligations | Share |
|---|--------|------------:|------:|
| 1 | LOYAL SOURCE GOVERNMENT SERVICES LLC | $493.4M | 17.4% |
| 2 | TITAN-AUXO, LLC | $110.2M | 3.9% |
| 3 | ANSIBLE GOVERNMENT SOLUTIONS LLC | $92.7M | 3.3% |
| 4 | TYONEK TECHNICAL SERVICES, LLC | $70.7M | 2.5% |
| 5 | PRIME PHYSICIANS TRI PROVIDERS LLC | $64.1M | 2.3% |

### Who is buying

| Agency | Obligations |
|--------|------------:|
| Department of Veterans Affairs | $829.5M |
| Department of Health and Human Services | $702.4M |
| Department of Homeland Security | $552.1M |
| Department of Defense | $448.2M |
| Department of Justice | $116.5M |

### Spend by fiscal year

```
FY2024   $1,002.8M   ████████████████████████████████
FY2025   $  907.4M   █████████████████████████████
FY2026   $  925.9M   █████████████████████████████▌
```

### CSV export — real file, real header

Every export carries its filters and its caveats in the file itself, so a spreadsheet that outlives this tool still explains what it contains:

```csv
# GovIntel export — generated 2026-12-29T16:38:04.351Z
# Filters: IT Staffing & Staff Augmentation; 3 NAICS codes; FY2024–FY2026
# Source: USAspending.gov award search API
# Award Amount is the award lifetime obligated total as published by the source;
# do not sum it to measure spending within the selected period.
Award ID,Contract Title,Vendor,Vendor UEI,Agency,Sub Agency,NAICS,NAICS Description,
PSC,Award Amount (award life),Total Outlays,Contract Type,Set Aside,Start Date,
End Date,State,Source,Official Link
70B03C24F00000046,MEDICAL SERVICES,LOYAL SOURCE GOVERNMENT SERVICES LLC,Y54FQAPG4TN5,
Department of Homeland Security,U.S. Customs and Border Protection,561320,
TEMPORARY HELP SERVICES,Q403,412314286.02,...
```

*504 rows · 190,840 bytes · generated in ~24 s directly from the live API.*

### Live state portal output

Seven state portals are queried automatically. Real totals retrieved during validation:

| State | Dataset | Retrieved |
|-------|---------|-----------|
| 🟢 NJ | YourMoney Agency Purchasing | **$9.99B** across 21,686 records (FY2024–26) |
| 🟢 OR | OregonBuys Purchases & Contracts | **$3.39B** across 91,322 records |
| 🟢 VT | Purchase Orders with Vendor Info | **$1.80B** across 111,271 records (FY2026) |
| 🟢 NY | Procurement Report for State Authorities | **$15.22B** (FY2024) |
| 🟢 TX | DIR Cooperative Contract Sales | **$3.38B** (FY2025) |
| 🟢 WA | Statewide Master Contract Sales | **$3.24B** (2025) |
| 🟢 DE | Statewide Central Contract Spend | **$940.2M** |

> ⚠️ **These seven numbers must not be added together.** Each state measures something different — NJ reports pre-aggregated fiscal-YTD purchasing, OR reports purchase-order value (an order placed, not cash paid), VT reports merchandise value per line. GovIntel prints that basis beside every figure and refuses to sum them.

---

## Inside

<table>
<tr>
<td width="50%" valign="top">

### Vendor Competition Explorer

Rank every recipient, compare two vendors head to head, and read concentration as **HHI with a plain-English label** rather than a bare number.

<img src="docs/screens/vendors-dark.png" alt="Vendor competition explorer" width="100%">

</td>
<td width="50%" valign="top">

### Agency Intelligence

Which agencies buy your category, how much they spend, and which vendors they favour.

<img src="docs/screens/agencies-dark.png" alt="Agency intelligence" width="100%">

</td>
</tr>
<tr>
<td width="50%" valign="top">

### NAICS Explorer

20 business categories mapped to NAICS codes, live search against the official registry, and your own custom codes. Mappings are **suggestions, never exclusive**.

<img src="docs/screens/naics-light.png" alt="NAICS explorer" width="100%">

</td>
<td width="50%" valign="top">

### Federal Analytics

Fiscal-year trend, contract types, set-aside breakdown and place of performance.

<img src="docs/screens/federal-light.png" alt="Federal analytics" width="100%">

</td>
</tr>
<tr>
<td width="50%" valign="top">

### Procurement Records

The underlying awards — searchable, sortable, paginated, exportable, each row linking to its **official government record**.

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

All 51 jurisdictions listed with portal URL, dataset, update cadence and integration status. **Seven are integrated. The other 44 say so plainly.**

<img src="docs/screens/sources-dark.png" alt="Data sources coverage" width="100%">

### Settings — the rules, written down

<img src="docs/screens/settings-dark.png" alt="Settings and integrity rules" width="100%">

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
│  10 pages · dark + light · URL-encoded filter state                  │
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

**Resilience.** Upstream calls get a 45-second budget with a generous first attempt and exponential backoff. API responses are cached at the CDN edge with `stale-while-revalidate`, so a slow upstream degrades into a slightly stale page rather than a spinner. If one panel's source fails, that panel reports the failure and the rest of the page still renders.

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

### State — seven integrated, and the rest labelled

All 51 state Socrata domains were probed against six procurement search terms. **Seven publish machine-readable procurement data usable without scraping:**

| State | Dataset | What its money column means |
|-------|---------|------------------------------|
| 🟢 **TX** | `data.texas.gov` · `w64c-ndf7` | Purchases via DIR cooperative contracts — actual spend |
| 🟢 **NY** | `data.ny.gov` · `ehig-g5x3` | Amount expended in the fiscal year by public authorities |
| 🟢 **WA** | `data.wa.gov` · `n8q6-4twj` | Vendor-reported sales against statewide master contracts |
| 🟢 **DE** | `data.delaware.gov` · `sifm-293u` | Monthly spend against statewide central contracts |
| 🟢 **NJ** | `data.nj.gov` · `ubnu-tqu7` | Fiscal-year-to-date purchasing, pre-aggregated by vendor and department |
| 🟢 **OR** | `data.oregon.gov` · `qyug-f2km` | Purchase-order total — an order placed, not cash paid |
| 🟢 **VT** | `data.vermont.gov` · `8ewu-igdm` | Merchandise value per purchase-order line |

The other 44 appear in the source directory with their portal URL, marked **not integrated**. That is not laziness — they publish nothing machine-readable to integrate *against*. Several (AZ, TN, NH, LA) block automated clients outright; others offer only bid stubs with no vendor column, or ARRA-era archives a decade out of date. GovIntel links to them and stops there.

> ⚠️ **State totals are not comparable to each other.** Each state measures something different, so every state figure is rendered beside its basis, and state and federal series are never summed.
>
> State datasets also carry **no NAICS codes**, so category filtering on a state portal is a keyword match against a description field. The UI labels it as such rather than implying code-level precision.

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

Rule 5 is the one that matters most in practice. `Award Amount` on a USAspending record is the **lifetime obligated total** for that award, not what was spent in your selected window. Summing it across a date range — which is the obvious thing to do, and what a naive dashboard does — overstates spending badly. GovIntel sums period obligations for spend figures and uses `Award Amount` only to describe individual awards.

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
DATABASE_URL="postgres://…" python etl/etl_state_socrata.py --states TX,NY,WA,DE,NJ,OR,VT --fy-start 2024 --fy-end 2026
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

Import the repo at **https://vercel.com/new** — the Next.js preset is detected automatically and **no environment variables are required**. Every push to `main` redeploys.

Or from the CLI:

```bash
npm i -g vercel
vercel --prod
```

> If your Vercel team enables SSO/Deployment Protection, deployment URLs ask visitors to log in. To make the site public: **Project → Settings → Deployment Protection → Vercel Authentication → Disabled**.

### What it costs to run

**Nothing, and nothing expires.** USAspending and the state Socrata portals are public and keyless. Vercel's Hobby plan hosts it free, and its GitHub integration is an account-level app connection rather than a token, so there is no credential to rotate or renew. SAM.gov is the single optional key, and the app degrades cleanly without it.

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
├── src/app/              # 10 pages + 11 API routes (App Router)
│   ├── page.tsx          #   landing page (static, no data fetching)
│   └── overview/         #   the dashboard
├── src/components/       # UI kit, charts, filter bar, map, data table
├── src/lib/              # usaspending · sam · state-connectors · states
│                         # naics-catalog · analytics · cache · db · http
├── db/migrations/        # 001_init.sql · 002_seed_sources.sql
├── etl/                  # etl_usaspending.py · etl_state_socrata.py · common.py
├── .github/workflows/    # refresh-data.yml  (daily)
├── docs/                 # hero art + screenshots
└── scripts/              # push-to-github.sh
```

### Adding a state portal

The connector interface is deliberately small. Implement five methods against a Socrata dataset and register it:

```ts
export interface StateConnector {
  code: string;                              // 'VT'
  source: StateSource;                       // dataset metadata
  amountBasis: string;                       // what the money column MEANS
  keywordField: string;                      // description column to search
  totals(q: StateQuery):   Promise<StateTotals>;
  trend(q: StateQuery):    Promise<TrendPoint[]>;
  vendors(q: StateQuery):  Promise<NamedAmount[]>;
  agencies(q: StateQuery): Promise<NamedAmount[]>;
  records(q: StateQuery):  Promise<StateRecord[]>;
}
```

`amountBasis` is required, not optional. A connector cannot be registered without stating what its numbers mean.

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
- **Keyless basemap** — the map uses OpenStreetMap tiles with a CSS-filtered dark variant, because every "free" dark tile provider now wants an API key

---

## Known limitations

- **State coverage is 7 of 51** — a reflection of what states publish, not a shortcut. The gap is visible on the Data Sources page.
- **State category filtering is keyword-based** — state datasets carry no NAICS codes, so it matches a description field and says so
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
