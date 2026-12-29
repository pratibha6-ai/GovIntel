<div align="center">

<img src="docs/hero.png" alt="GovIntel — government procurement competition intelligence" width="100%">

# GovIntel

### Government Procurement Competition Intelligence

**Who is winning government contracts in your industry — and is that market worth entering?**

GovIntel answers that in about ten seconds, from official government APIs, for free.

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
![License](https://img.shields.io/badge/license-MIT-34D399?style=flat-square)

**No API key. No database. No signup.** Clone it, run it, it works.

</div>

---

## Contents

| | |
|---|---|
| [Why this exists](#why-this-exists) | The data is public but effectively unusable |
| [Who it helps](#who-it-helps) | Bidders, journalists, students, developers |
| [Take a tour](#take-a-tour) | Every screen, with what it tells you |
| [Real output](#real-output) | Actual numbers from a live run |
| [How it works](#how-it-works) | Architecture and resilience |
| [Run it yourself](#run-it-yourself) | Two commands, then deploy free |
| [Data sources](#data-sources-and-coverage) | What is covered, and what honestly is not |
| [Integrity rules](#data-integrity-rules) | The ten rules, enforced in code |
| [Optional setup](#optional-setup) | SAM.gov, Postgres, Python ETL |
| [Limitations](#known-limitations) | Stated plainly |

---

## Why this exists

The United States government publishes **every contract it awards** — who won it, which agency bought it, how much it was worth, what it was for. All public. All free.

It is also close to unusable.

USAspending.gov holds tens of millions of records behind a paginated JSON API with no aggregation helpers worth the name. Every state that publishes procurement data invents its own schema, its own column names, and its own meaning for the word *"amount"*. Answering a question as ordinary as **"who are my competitors and how much are they winning?"** means writing code, reading API docs, and knowing in advance which numbers are safe to add together.

Most people who need that answer will not do that. So they pay thousands a year for a commercial platform, or they guess.

**GovIntel is the layer in between.** Pick an industry from a dropdown; it builds the competitive picture from the same public APIs.

---

## Who it helps

<table>
<tr>
<td width="25%" valign="top">

### 🏢 Small businesses
**bidding on contracts**

The hardest part of bidding is knowing whether you stand a chance. If one incumbent holds 60% of a category, that is worth knowing *before* three weeks of proposal writing. If it is split across forty vendors with nobody above 5%, that is worth knowing too — it means there is room.

</td>
<td width="25%" valign="top">

### 📰 Journalists
**and civic watchdogs**

Concentration metrics, set-aside shares and agency spending are the raw material of accountability reporting. Every figure links back to its official record, so a claim can be checked by the person reading it.

</td>
<td width="25%" valign="top">

### 🎓 Students
**and analysts**

Procurement data is full of traps: award ceilings that look like spending, state totals measuring different things, "market share" quoted without saying share *of what*. GovIntel labels each trap instead of hiding it.

</td>
<td width="25%" valign="top">

### 💻 Developers

A complete, deployable reference for consuming awkward government APIs — retries with backoff, stale-while-revalidate caching, graceful partial failure, and a typed connector interface where adding a state portal is one file.

</td>
</tr>
</table>

> **What it is not:** a bid-writing tool, a CRM, or a source of legal truth. It is a fast way to understand a market before committing time to it. Verify anything consequential against the primary source — every figure links to it.

---

## Take a tour

### It opens with a landing page, not a loading spinner

<img src="docs/screens/landing-dark.png" alt="GovIntel landing page with Get Started button" width="100%">

The landing page fetches **no data**, so it paints in about **0.3 seconds** even when the government APIs are having a slow day. **Get Started** takes you into the dashboard.

<br>

### The dashboard answers the obvious questions first

<img src="docs/screens/overview-dark.png" alt="GovIntel overview dashboard, dark mode" width="100%">

Eight KPIs across the top — awards, obligations, vendors, agencies, set-aside value, average award, top-vendor share. Below them, spending by fiscal year, the vendor mix, and the agency breakdown. One filter bar drives every page: business category, NAICS codes, fiscal years, and federal / state / combined.

Note the **Open Opportunities** tile reading *"SAM.gov key not configured"* rather than showing a zero. A missing integration says so; it never fakes a number.

<br>

### Both themes are designed, not inverted

<img src="docs/screens/overview-light.png" alt="GovIntel overview dashboard, light mode" width="100%">

Light mode uses blue-tinted shadows, because neutral grey reads as dirt on white. The theme follows your operating system on first visit; once you choose, your choice wins.

<br>

### Vendor competition — the core question

<img src="docs/screens/vendors-dark.png" alt="Vendor competition explorer with HHI and treemap" width="100%">

Concentration is reported as **HHI with a plain-English label**, not a bare number — here *400, "Unconcentrated"*. The treemap shows relative vendor size at a glance; the table ranks all 300 analysed recipients with obligations and share, and lets you compare any two head to head.

The footnote matters: *"Computed over the top 300 recipients… more recipients exist upstream, so HHI is a lower bound and shares are indicative."* That is the honest version of a number most dashboards state as fact.

<br>

### Agency intelligence — who actually buys

<img src="docs/screens/agencies-dark.png" alt="Agency intelligence page" width="100%">

Which agencies purchase your category, how much they spend, and which vendors they favour. Useful for deciding where to aim a capability statement.

<br>

### Federal analytics — the shape of the spend

<img src="docs/screens/federal-light.png" alt="Federal analytics page" width="100%">

Fiscal-year trend, contract types, set-aside breakdown, and place of performance.

<br>

### NAICS explorer — find the right codes

<img src="docs/screens/naics-light.png" alt="NAICS explorer page" width="100%">

Twenty business categories pre-mapped to NAICS codes, live search against the official registry, and your own custom codes. Mappings are **suggestions, never exclusive** — you can always add a code the category did not think of.

<br>

### State analytics — seven live portals and an honest map

<img src="docs/screens/states-light.png" alt="State analytics page with activity map" width="100%">

**51 jurisdictions tracked · 7 with structured data integrated · 44 portal-link only.** The app shows that split rather than implying national coverage. The basemap is OpenStreetMap — free, no API key.

<br>

### Procurement records — the evidence underneath

<img src="docs/screens/records-dark.png" alt="Procurement records table" width="100%">

Every underlying award: searchable, sortable, paginated, exportable to CSV, each row linking to its **official government record**. Fields with no published value read `not published` rather than being left blank or guessed.

<br>

### Data sources — coverage, stated plainly

<img src="docs/screens/sources-dark.png" alt="Data sources page listing all 51 jurisdictions" width="100%">

All 51 jurisdictions with portal URL, dataset, update cadence and integration status. Seven are integrated. **The other 44 say so.**

<br>

### Settings — the rules, written down

<img src="docs/screens/settings-dark.png" alt="Settings page listing the ten integrity rules" width="100%">

Theme, cache controls, and the ten integrity rules the app follows — visible to the user, not buried in a readme.

<br>

<div align="center">

### Responsive to 390px

<img src="docs/screens/mobile-dark.png" alt="GovIntel on a phone" width="300">

</div>

---

## Real output

Everything below is **actual output from a live run** — not a mock-up. Filter: *IT Staffing & Staff Augmentation* (NAICS 561320, 561311, 561330), FY2024–FY2026, federal.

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

An HHI of 400 sits well below the 1,500 threshold the DOJ treats as the start of moderate concentration. So despite one vendor holding 17%, **this market is genuinely competitive** — which is exactly the kind of conclusion the tool exists to support, and exactly the kind you cannot reach by eyeballing a list of contracts.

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

### CSV export — a real file, with its caveats inside it

Exports carry their filters *and* their warnings in the file, so a spreadsheet that outlives this tool still explains what it contains:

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

*504 rows · 190,840 bytes · pulled live from the API in ~24 s.*

### Live state portal output

Seven state portals are queried automatically. Real totals retrieved during validation:

| State | Dataset | Retrieved |
|-------|---------|-----------|
| 🟢 **NY** | Procurement Report for State Authorities | **$15.22B** (FY2024) |
| 🟢 **NJ** | YourMoney Agency Purchasing | **$9.99B** · 21,686 records (FY2024–26) |
| 🟢 **OR** | OregonBuys Purchases & Contracts | **$3.39B** · 91,322 records |
| 🟢 **TX** | DIR Cooperative Contract Sales | **$3.38B** (FY2025) |
| 🟢 **WA** | Statewide Master Contract Sales | **$3.24B** (2025) |
| 🟢 **VT** | Purchase Orders with Vendor Info | **$1.80B** · 111,271 records (FY2026) |
| 🟢 **DE** | Statewide Central Contract Spend | **$940.2M** |

> ⚠️ **Do not add these seven numbers together.** Each state measures something different: NJ reports pre-aggregated fiscal-YTD purchasing, OR reports purchase-order value (an order placed, not cash paid), VT reports merchandise value per line. GovIntel prints that basis beside every figure and refuses to sum them.

---

## How it works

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

**The database is optional by design.** With no `DATABASE_URL`, the app queries the government APIs live behind an in-memory cache — so it deploys with zero credentials. Set `DATABASE_URL` and the same code paths transparently switch to Postgres for caching, saved filters and the ETL warehouse.

**Built for a slow upstream.** USAspending can take 20–30 seconds when degraded. Calls get a 45-second budget with a generous first attempt and exponential backoff; responses are cached at the CDN edge with `stale-while-revalidate`, so a slow upstream becomes a slightly stale page rather than a spinner. If one panel's source fails, that panel reports it and the rest of the page still renders.

---

## Run it yourself

```bash
git clone <your-repo-url>
cd govintel
npm install
npm run dev
```

Open **http://localhost:3000**. That is the whole setup — USAspending.gov needs no key.

```bash
npm run build && npm start     # production build
npx tsc --noEmit               # type check
```

Requires Node.js 18.18+ (20 LTS recommended).

### Deploy free, forever

Import the repo at **https://vercel.com/new** — the Next.js preset is detected automatically and **no environment variables are required**. Every push to `main` redeploys.

**What it costs to run: nothing, and nothing expires.** USAspending and the state Socrata portals are public and keyless. Vercel's Hobby plan hosts it free, and its GitHub integration is an account-level app connection rather than a token, so there is no credential to rotate. SAM.gov is the single optional key, and the app degrades cleanly without it.

> If your Vercel team enables Deployment Protection, visitors are asked to log in. To make the site public: **Project → Settings → Deployment Protection → Vercel Authentication → Disabled**.

---

## Data sources and coverage

### Federal — complete

| Source | Key | Used for |
|--------|-----|----------|
| [USAspending.gov](https://api.usaspending.gov/) | none | Prime contract awards, obligations by FY, recipient/agency/state aggregation, NAICS reference |
| [SAM.gov Opportunities](https://open.gsa.gov/api/get-opportunities-public-api/) | free, optional | Active solicitations — kept strictly apart from award analysis |

Federal search covers **FY2008 → present** (the API rejects dates before 2007-10-01).

### State — seven integrated, forty-four honestly labelled

All 51 state Socrata domains were probed against six procurement search terms. **Seven publish machine-readable procurement data usable without scraping:**

| State | Dataset | What its money column actually means |
|-------|---------|------------------------------|
| 🟢 **TX** | `data.texas.gov` · `w64c-ndf7` | Purchases via DIR cooperative contracts — actual spend |
| 🟢 **NY** | `data.ny.gov` · `ehig-g5x3` | Amount expended in the fiscal year by public authorities |
| 🟢 **WA** | `data.wa.gov` · `n8q6-4twj` | Vendor-reported sales against statewide master contracts |
| 🟢 **DE** | `data.delaware.gov` · `sifm-293u` | Monthly spend against statewide central contracts |
| 🟢 **NJ** | `data.nj.gov` · `ubnu-tqu7` | Fiscal-year-to-date purchasing, pre-aggregated by vendor and department |
| 🟢 **OR** | `data.oregon.gov` · `qyug-f2km` | Purchase-order total — an order placed, not cash paid |
| 🟢 **VT** | `data.vermont.gov` · `8ewu-igdm` | Merchandise value per purchase-order line |

The other 44 appear in the source directory with their portal URL, marked **not integrated**. That is not laziness — they publish nothing machine-readable to integrate *against*. Several (AZ, TN, NH, LA) block automated clients outright; others offer only bid stubs with no vendor column, or ARRA-era archives a decade out of date. GovIntel links to them and stops there.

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
| 5 | **Ceiling ≠ spending** — `Award Amount` is an award-lifetime total, never summed to measure spend in a window |
| 6 | **No double counting** — transaction-level and award-level aggregations are never mixed |
| 7 | **Vendor identity normalised** — suffix and punctuation variants collapse before ranking, and the UI says so |
| 8 | **Primes vs subcontractors** — only prime awards are analysed by default |
| 9 | **No inferred recompetes** — an expiring contract is not an upcoming opportunity |
| 10 | **Market share is relative** — every share and HHI is labelled *"relative to the selected dataset and filters"* |

**Rule 5 is the one that matters most in practice.** `Award Amount` on a USAspending record is the *lifetime obligated total* for that award — not what was spent in your selected window. Summing it across a date range is the obvious thing to do, and it is what a naive dashboard does, and it overstates spending badly. GovIntel sums period obligations for spend figures and uses `Award Amount` only to describe individual awards.

---

## Optional setup

Everything below is optional. The app is fully functional without any of it.

<details>
<summary><b>SAM.gov — live open solicitations</b></summary>

<br>

Without a key, opportunity features show a clear **"SAM.gov not configured"** panel — never placeholder rows.

1. Register at **https://api.data.gov/signup/** — free, the key arrives by email in about a minute
2. Sign in at **https://sam.gov/**
3. Profile menu → **Account Details**
4. Scroll to **API Key** → **Generate/Link**, paste the api.data.gov key
5. Add it:
   - Local → `SAM_API_KEY=your_key` in `.env.local`
   - Vercel → **Project → Settings → Environment Variables**, then redeploy

Free tier allows 1,000 requests/hour. The key is read server-side only and never reaches the browser.

</details>

<details>
<summary><b>Postgres — persistent cache, saved filters, ETL warehouse</b></summary>

<br>

```bash
# 1. Create a free Postgres at supabase.com or neon.tech
# 2. Apply the migrations (both are idempotent)
psql "$DATABASE_URL" -f db/migrations/001_init.sql
psql "$DATABASE_URL" -f db/migrations/002_seed_sources.sql
```

**Tables:** `naics_categories`, `naics_codes`, `vendors`, `agencies`, `awards`, `procurement_sources`, `users_saved_filters`, plus `api_cache` and `etl_runs`. Indexed on NAICS, vendor, agency, state, dates and fiscal year, with trigram indexes for fuzzy name search.

Duplicate protection is a unique index on `(source, award_id, coalesce(source_record_id,''))`. State rows — transaction-level, and often sharing a contract number — get a deterministic row hash as `source_record_id`, so individual purchases survive while re-runs stay idempotent.

> TLS is negotiated from the connection string: hosted providers get it, localhost and unix sockets do not. Forcing it everywhere silently breaks local development.

</details>

<details>
<summary><b>Python ETL — scheduled bulk loads</b></summary>

<br>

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

`.github/workflows/refresh-data.yml` runs this daily at **06:15 UTC**, plus on demand. Add `DATABASE_URL` under **Settings → Secrets and variables → Actions**. GitHub Actions is used rather than Vercel Cron because cron and long functions are constrained on Vercel's Hobby plan, while Actions is free for public repos. A failing state portal cannot fail the federal job.

</details>

<details>
<summary><b>Environment variables — all optional</b></summary>

<br>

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

</details>

<details>
<summary><b>Project layout &amp; adding a state portal</b></summary>

<br>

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

</details>

<details>
<summary><b>Design system</b></summary>

<br>

- **Two designed themes** — deep indigo console vs. cool paper; light mode uses blue-tinted shadows, because neutral grey reads as dirt on white
- **Layered depth** — a tight contact shadow plus a soft ambient one, with a lit top edge
- **Performance-aware** — only `transform` and `box-shadow` animate, so hover stays on the GPU compositor; no looping animations; `prefers-reduced-motion` disables the lift entirely
- **Colour with meaning** — each KPI owns a hue via a single `--tint` token driving its aura, icon and value together
- **Accessible** — 32px+ controls, visible focus rings, labelled theme toggle, responsive to 390px
- **Keyless basemap** — OpenStreetMap tiles with a CSS-filtered dark variant, because every "free" dark tile provider now wants an API key

</details>

---

## Known limitations

- **State coverage is 7 of 51** — a reflection of what states publish, not a shortcut. The gap is visible on the Data Sources page.
- **State category filtering is keyword-based** — state datasets carry no NAICS codes, so it matches a description field, and says so
- **Federal search starts at FY2008** — earlier data needs USAspending's bulk download
- **Prime awards only** — subawards are a separate endpoint and are not mixed in
- **Market share is dataset-relative** — computed over the filtered slice, not the whole addressable market
- **Vendor normalisation is heuristic** — it collapses spelling variants but will not know two subsidiaries share a parent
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
