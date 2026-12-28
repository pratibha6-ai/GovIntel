import { fetchJson } from './http';
import { fyToRange, MIN_SEARCH_DATE } from './filters';
import { SMALL_BUSINESS_CODES } from './naics-catalog';
import type { Filters, NamedAmount, AwardRow } from './types';

const BASE = process.env.USASPENDING_API_BASE ?? 'https://api.usaspending.gov/api/v2';
export const USASPENDING = { name: 'USAspending.gov', url: 'https://api.usaspending.gov/' };

const SOURCE = 'USAspending.gov';

/** Public award permalink for provenance ("Open original government record"). */
export function awardUrl(generatedInternalId: string | null): string | null {
  return generatedInternalId ? `https://www.usaspending.gov/award/${encodeURIComponent(generatedInternalId)}` : null;
}

function timePeriod(f: Filters) {
  if (f.dateFrom || f.dateTo) {
    const start = f.dateFrom && f.dateFrom > MIN_SEARCH_DATE ? f.dateFrom : MIN_SEARCH_DATE;
    const end = f.dateTo ?? new Date().toISOString().slice(0, 10);
    return [{ start_date: start, end_date: end }];
  }
  const lo = Math.min(f.fyStart, f.fyEnd);
  const hi = Math.max(f.fyStart, f.fyEnd);
  const out = [];
  for (let fy = lo; fy <= hi; fy++) {
    const r = fyToRange(fy);
    out.push({ start_date: r.start_date < MIN_SEARCH_DATE ? MIN_SEARCH_DATE : r.start_date, end_date: r.end_date });
  }
  return out;
}

/** Translate GovIntel filters into a USAspending `filters` object. */
export function buildFilters(f: Filters, overrides: Record<string, unknown> = {}): Record<string, unknown> {
  const out: Record<string, unknown> = {
    award_type_codes: f.awardTypes.length ? f.awardTypes : ['A', 'B', 'C', 'D'],
    time_period: timePeriod(f),
  };
  if (f.naics.length) out.naics_codes = { require: f.naics };
  if (f.states.length) out.place_of_performance_locations = f.states.map((s) => ({ country: 'USA', state: s }));
  if (f.agencies.length) out.agencies = f.agencies.map((name) => ({ type: 'awarding', tier: 'toptier', name }));
  if (f.vendor) out.recipient_search_text = [f.vendor];
  if (f.keyword) out.keywords = [f.keyword];
  if (f.setAsideOnly) out.set_aside_type_codes = SMALL_BUSINESS_CODES;
  if (f.awardMin !== null || f.awardMax !== null) {
    out.award_amounts = [
      {
        ...(f.awardMin !== null ? { lower_bound: f.awardMin } : {}),
        ...(f.awardMax !== null ? { upper_bound: f.awardMax } : {}),
      },
    ];
  }
  return { ...out, ...overrides };
}

// ---------------------------------------------------------------------------
// Endpoints
// ---------------------------------------------------------------------------

interface CategoryResponse {
  results: { name: string | null; code: string | null; id: string | number | null; amount: number }[];
  page_metadata?: { hasNext?: boolean };
}

/**
 * Top-N for a category (recipient, awarding_agency, naics, state_territory...).
 * Pages until `maxPages` so we can report "N+" honestly rather than guessing.
 * NOTE: amounts here are TRANSACTION OBLIGATIONS inside the period, which is
 * the correct basis for period-over-period comparison and market share.
 */
export async function categoryTop(
  category: string,
  f: Filters,
  { limit = 100, maxPages = 1, extra = {} }: { limit?: number; maxPages?: number; extra?: Record<string, unknown> } = {},
): Promise<{ rows: NamedAmount[]; partial: boolean }> {
  const rows: NamedAmount[] = [];
  let partial = false;
  for (let page = 1; page <= maxPages; page++) {
    const res = await fetchJson<CategoryResponse>(`${BASE}/search/spending_by_category/${category}/`, {
      method: 'POST',
      source: SOURCE,
      body: { filters: buildFilters(f, extra), limit, page },
    });
    for (const r of res.results ?? []) {
      if (!r.name) continue;
      rows.push({ name: r.name, amount: Number(r.amount) || 0, code: r.code ?? null, id: r.id != null ? String(r.id) : null });
    }
    partial = Boolean(res.page_metadata?.hasNext);
    if (!partial) break;
  }
  return { rows, partial };
}

interface OverTimeResponse {
  results: { time_period: { fiscal_year: string; quarter?: string; month?: string }; aggregated_amount: number }[];
}

export async function overTime(
  f: Filters,
  group: 'fiscal_year' | 'quarter' | 'month' = 'fiscal_year',
  extra: Record<string, unknown> = {},
): Promise<{ period: string; amount: number }[]> {
  const res = await fetchJson<OverTimeResponse>(`${BASE}/search/spending_over_time/`, {
    method: 'POST',
    source: SOURCE,
    body: { group, filters: buildFilters(f, extra) },
  });
  return (res.results ?? []).map((r) => {
    const tp = r.time_period;
    const period = group === 'fiscal_year' ? `FY${tp.fiscal_year}` : group === 'quarter' ? `FY${tp.fiscal_year} Q${tp.quarter}` : `${tp.fiscal_year}-${String(tp.month ?? '').padStart(2, '0')}`;
    return { period, amount: Number(r.aggregated_amount) || 0 };
  });
}

/** Sum of transaction obligations for the slice. The canonical "total value". */
export async function totalObligations(f: Filters, extra: Record<string, unknown> = {}): Promise<number> {
  const series = await overTime(f, 'fiscal_year', extra);
  return series.reduce((s, p) => s + p.amount, 0);
}

export async function awardCount(f: Filters, extra: Record<string, unknown> = {}): Promise<number> {
  const res = await fetchJson<{ results: Record<string, number> }>(`${BASE}/search/spending_by_award_count/`, {
    method: 'POST',
    source: SOURCE,
    body: { filters: buildFilters(f, extra) },
  });
  const r = res.results ?? {};
  return (r.contracts ?? 0) + (r.idvs ?? 0);
}

const AWARD_FIELDS = [
  'Award ID',
  'Recipient Name',
  'Recipient UEI',
  'Awarding Agency',
  'Awarding Sub Agency',
  'Award Amount',
  'Total Outlays',
  'Description',
  'Contract Award Type',
  'naics_code',
  'naics_description',
  'psc_code',
  'Start Date',
  'End Date',
  'Place of Performance State Code',
  'Set Aside Type',
  'recipient_id',
  'generated_internal_id',
];

interface AwardSearchResponse {
  results: Record<string, unknown>[];
  page_metadata?: { page: number; hasNext: boolean };
}

/**
 * Award-level rows. `Award Amount` is the award's obligated total (award life),
 * NOT the obligation inside the selected window - never sum this column to get
 * period spending; use totalObligations() for that.
 */
export async function awardSearch(
  f: Filters,
  { page = 1, limit = 25, sort = 'Award Amount', order = 'desc' as 'asc' | 'desc', extra = {} }: { page?: number; limit?: number; sort?: string; order?: 'asc' | 'desc'; extra?: Record<string, unknown> } = {},
): Promise<{ rows: AwardRow[]; hasNext: boolean }> {
  const res = await fetchJson<AwardSearchResponse>(`${BASE}/search/spending_by_award/`, {
    method: 'POST',
    source: SOURCE,
    body: { filters: buildFilters(f, extra), fields: AWARD_FIELDS, page, limit, sort, order, subawards: false },
  });

  const rows: AwardRow[] = (res.results ?? []).map((r) => {
    const gid = (r.generated_internal_id as string) ?? null;
    const amount = r['Award Amount'];
    const outlays = r['Total Outlays'];
    return {
      awardId: (r['Award ID'] as string) ?? '—',
      internalId: gid,
      recipient: (r['Recipient Name'] as string) ?? 'Unknown recipient',
      recipientUei: (r['Recipient UEI'] as string) ?? null,
      agency: (r['Awarding Agency'] as string) ?? 'Unknown agency',
      subAgency: (r['Awarding Sub Agency'] as string) ?? null,
      amount: typeof amount === 'number' ? amount : null,
      outlays: typeof outlays === 'number' ? outlays : null,
      description: (r['Description'] as string) ?? null,
      contractType: (r['Contract Award Type'] as string) ?? null,
      naics: (r['naics_code'] as string) ?? null,
      naicsDescription: (r['naics_description'] as string) ?? null,
      psc: (r['psc_code'] as string) ?? null,
      startDate: (r['Start Date'] as string) ?? null,
      endDate: (r['End Date'] as string) ?? null,
      state: (r['Place of Performance State Code'] as string) ?? null,
      setAside: (r['Set Aside Type'] as string) ?? null,
      source: 'USAspending.gov (federal)',
      sourceUrl: awardUrl(gid),
    };
  });

  return { rows, hasNext: Boolean(res.page_metadata?.hasNext) };
}

export interface NaicsNode { naics: string; naics_description: string; count?: number; year_retired?: number | null; children?: NaicsNode[] }

/** Official NAICS registry search (hierarchical). Empty filter returns 2-digit sectors. */
export async function naicsSearch(filter?: string): Promise<NaicsNode[]> {
  const qs = filter ? `?filter=${encodeURIComponent(filter)}` : '';
  const res = await fetchJson<{ results: NaicsNode[] }>(`${BASE}/references/naics/${qs}`, { source: SOURCE });
  return res.results ?? [];
}

export async function naicsDetail(code: string): Promise<NaicsNode | null> {
  const res = await fetchJson<{ results: NaicsNode | NaicsNode[] }>(`${BASE}/references/naics/${encodeURIComponent(code)}/`, { source: SOURCE });
  const r = res.results;
  return Array.isArray(r) ? r[0] ?? null : r ?? null;
}

export interface AgencyRef { agency_name: string; toptier_code: string; abbreviation: string | null; agency_slug: string | null }

export async function topTierAgencies(): Promise<AgencyRef[]> {
  const res = await fetchJson<{ results: AgencyRef[] }>(`${BASE}/references/toptier_agencies/`, { source: SOURCE });
  return (res.results ?? [])
    .filter((a) => a.agency_name)
    .sort((a, b) => a.agency_name.localeCompare(b.agency_name));
}
