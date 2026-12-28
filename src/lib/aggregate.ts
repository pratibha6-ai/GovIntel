import { categoryTop, overTime, totalObligations, awardCount, buildFilters } from './usaspending';
import { liveConnectors, type StateConnector } from './state-connectors';
import { SMALL_BUSINESS_CODES, STATE_KEYWORD } from './naics-catalog';
import { concentration, safeDiv, type Concentration } from './analytics';
import { settle } from './api';
import { samConfigured, searchOpportunities } from './sam';
import type { Filters, Kpis, NamedAmount, TrendPoint } from './types';

export interface OverviewData {
  kpis: Kpis;
  trend: TrendPoint[];
  topVendors: NamedAmount[];
  agencies: NamedAmount[];
  states: NamedAmount[];
  naicsBreakdown: NamedAmount[];
  setAside: { setAsideObligations: number; otherObligations: number };
  concentration: Concentration;
  stateCoverage: { code: string; state: string; obligations: number; records: number; basis: string; keyword: string | null; keywordZero: boolean; baselineObligations: number | null; baselineRecords: number | null }[];
  errors: { widget: string; message: string }[];
}

export function stateKeywordFor(f: Filters): string | null {
  return f.keyword ?? STATE_KEYWORD[f.categoryId] ?? null;
}

/** Fiscal-year window shared by federal and state queries. */
function fyWindow(f: Filters) {
  return { fyStart: Math.min(f.fyStart, f.fyEnd), fyEnd: Math.max(f.fyStart, f.fyEnd) };
}

export async function stateSlice(f: Filters) {
  const { fyStart, fyEnd } = fyWindow(f);
  const keyword = stateKeywordFor(f);
  const wanted = f.states.length ? f.states : undefined;
  const connectors = liveConnectors(wanted);
  const errors: { widget: string; message: string }[] = [];

  const results = await Promise.all(
    connectors.map(async (c: StateConnector) => {
      const q = { fyStart, fyEnd, keyword, vendor: f.vendor, limit: 25 };
      const totals = await settle(`state:${c.code}:totals`, () => c.totals(q), { obligations: 0, records: 0, smallBusinessObligations: null, smallBusinessLabel: null }, errors);

      // Distinguish "keyword matched nothing" from "dataset is empty": re-query
      // without the keyword so the UI can say which it is instead of showing a
      // bare $0 that looks like a broken integration.
      let baseline: { obligations: number; records: number } | null = null;
      if (keyword && totals.records === 0) {
        const b = await settle(`state:${c.code}:baseline`, () => c.totals({ ...q, keyword: null }), null, errors);
        if (b) baseline = { obligations: b.obligations, records: b.records };
      }
      const trend = await settle(`state:${c.code}:trend`, () => c.trend(q), [] as { period: string; amount: number }[], errors);
      const vendors = await settle(`state:${c.code}:vendors`, () => c.vendors(q), [] as NamedAmount[], errors);
      const agencies = await settle(`state:${c.code}:agencies`, () => c.agencies(q), [] as NamedAmount[], errors);
      return { connector: c, totals, trend, vendors, agencies, baseline };
    }),
  );

  return { results, errors, keyword, fyStart, fyEnd };
}

export async function buildOverview(f: Filters): Promise<OverviewData> {
  const errors: { widget: string; message: string }[] = [];
  const includeFederal = f.level !== 'state';
  const includeState = f.level !== 'federal';

  const sbOverride = { set_aside_type_codes: SMALL_BUSINESS_CODES };

  const [fedTrend, vendorPage, agencyPage, statePage, naicsPage, obligations, count, sbObligations, opps, stateData] = await Promise.all([
    includeFederal ? settle('trend', () => overTime(f, 'fiscal_year'), [], errors) : Promise.resolve([]),
    includeFederal ? settle('vendors', () => categoryTop('recipient', f, { limit: 100, maxPages: 2 }), { rows: [], partial: false }, errors) : Promise.resolve({ rows: [] as NamedAmount[], partial: false }),
    includeFederal ? settle('agencies', () => categoryTop('awarding_agency', f, { limit: 100 }), { rows: [], partial: false }, errors) : Promise.resolve({ rows: [] as NamedAmount[], partial: false }),
    includeFederal ? settle('states', () => categoryTop('state_territory', f, { limit: 60 }), { rows: [], partial: false }, errors) : Promise.resolve({ rows: [] as NamedAmount[], partial: false }),
    includeFederal ? settle('naics', () => categoryTop('naics', f, { limit: 25 }), { rows: [], partial: false }, errors) : Promise.resolve({ rows: [] as NamedAmount[], partial: false }),
    includeFederal ? settle('obligations', () => totalObligations(f), 0, errors) : Promise.resolve(0),
    includeFederal ? settle('awardCount', () => awardCount(f), 0, errors) : Promise.resolve(0),
    includeFederal && !f.setAsideOnly
      ? settle('setAside', () => totalObligations(f, sbOverride), 0, errors)
      : Promise.resolve(null),
    samConfigured() ? settle('opportunities', () => searchOpportunities({ naics: f.naics, states: f.states, days: 60, limit: 1 }), null, errors) : Promise.resolve(null),
    includeState ? settle('stateData', () => stateSlice(f), null, errors) : Promise.resolve(null),
  ]);

  if (stateData?.errors.length) errors.push(...stateData.errors);

  const stateTotal = stateData?.results.reduce((s, r) => s + r.totals.obligations, 0) ?? 0;
  const stateRecords = stateData?.results.reduce((s, r) => s + r.totals.records, 0) ?? 0;
  const stateSb = stateData?.results.reduce((s, r) => s + (r.totals.smallBusinessObligations ?? 0), 0) ?? 0;

  // ---- Trend: federal and state kept as separate series, never summed into
  // one "total" line, because their coverage is not comparable.
  const periods = new Map<string, TrendPoint>();
  for (const p of fedTrend) periods.set(p.period, { period: p.period, federal: p.amount, state: null });
  if (stateData) {
    for (const r of stateData.results) {
      for (const p of r.trend) {
        const existing = periods.get(p.period) ?? { period: p.period, federal: null, state: 0 };
        existing.state = (existing.state ?? 0) + p.amount;
        periods.set(p.period, existing);
      }
    }
  }
  const trend = [...periods.values()].sort((a, b) => a.period.localeCompare(b.period));

  // ---- Vendors: merge federal + state rankings when combined.
  let topVendors = vendorPage.rows;
  if (includeState && stateData) {
    const merged = new Map<string, NamedAmount>();
    for (const v of vendorPage.rows) merged.set(v.name.toUpperCase(), { ...v });
    for (const r of stateData.results) {
      for (const v of r.vendors) {
        const key = v.name.toUpperCase();
        const prev = merged.get(key);
        if (prev) prev.amount += v.amount;
        else merged.set(key, { ...v });
      }
    }
    topVendors = [...merged.values()].sort((a, b) => b.amount - a.amount);
  }

  const totalObl = (includeFederal ? obligations : 0) + (includeState ? stateTotal : 0);
  const conc = concentration({ top: topVendors, total: totalObl, partial: vendorPage.partial });

  let agencies = agencyPage.rows;
  if (includeState && stateData) {
    agencies = [...agencies, ...stateData.results.flatMap((r) => r.agencies)].sort((a, b) => b.amount - a.amount);
  }

  const sbTotal = (sbObligations ?? (f.setAsideOnly ? obligations : 0)) + (includeState ? stateSb : 0);
  const totalCount = count + stateRecords;

  const kpis: Kpis = {
    awardCount: totalCount || null,
    obligations: totalObl || null,
    uniqueVendors: topVendors.length || null,
    uniqueVendorsPartial: vendorPage.partial,
    uniqueAgencies: agencies.length || null,
    uniqueAgenciesPartial: agencyPage.partial,
    setAsideObligations: sbTotal || null,
    setAsideShare: safeDiv(sbTotal, totalObl),
    avgAward: totalCount > 0 ? totalObl / totalCount : null,
    topVendorShare: conc.top1Share,
    topVendorName: topVendors[0]?.name ?? null,
    openOpportunities: opps?.configured ? opps.total : null,
    opportunitiesConfigured: samConfigured(),
  };

  return {
    kpis,
    trend,
    topVendors: topVendors.slice(0, 10),
    agencies: agencies.slice(0, 12),
    states: statePage.rows,
    naicsBreakdown: naicsPage.rows,
    setAside: { setAsideObligations: sbTotal, otherObligations: Math.max(totalObl - sbTotal, 0) },
    concentration: conc,
    stateCoverage:
      stateData?.results.map((r) => ({
        code: r.connector.code,
        state: r.connector.source.state,
        obligations: r.totals.obligations,
        records: r.totals.records,
        basis: r.connector.amountBasis,
        keyword: stateData.keyword,
        keywordZero: Boolean(r.baseline),
        baselineObligations: r.baseline?.obligations ?? null,
        baselineRecords: r.baseline?.records ?? null,
      })) ?? [],
    errors,
  };
}

/** Per-NAICS comparison used by the NAICS Explorer. */
export async function compareNaics(f: Filters): Promise<{ code: string; obligations: number; awards: number; avgAward: number | null; vendors: number; vendorsPartial: boolean }[]> {
  const codes = f.naics.slice(0, 8);
  return Promise.all(
    codes.map(async (code) => {
      const single: Filters = { ...f, naics: [code] };
      const [obl, cnt, vend] = await Promise.all([
        totalObligations(single).catch(() => 0),
        awardCount(single).catch(() => 0),
        categoryTop('recipient', single, { limit: 100 }).catch(() => ({ rows: [], partial: false })),
      ]);
      return {
        code,
        obligations: obl,
        awards: cnt,
        avgAward: cnt > 0 ? obl / cnt : null,
        vendors: vend.rows.length,
        vendorsPartial: vend.partial,
      };
    }),
  );
}

/** Everything the Vendor Competition Explorer needs for one vendor. */
export async function vendorProfile(f: Filters, vendorName: string) {
  const scoped: Filters = { ...f, vendor: vendorName };
  const [obl, cnt, agencies, states, naics, trend] = await Promise.all([
    totalObligations(scoped).catch(() => 0),
    awardCount(scoped).catch(() => 0),
    categoryTop('awarding_agency', scoped, { limit: 50 }).catch(() => ({ rows: [], partial: false })),
    categoryTop('state_territory', scoped, { limit: 60 }).catch(() => ({ rows: [], partial: false })),
    categoryTop('naics', scoped, { limit: 25 }).catch(() => ({ rows: [], partial: false })),
    overTime(scoped, 'fiscal_year').catch(() => []),
  ]);
  return {
    name: vendorName,
    obligations: obl,
    awards: cnt,
    agencies: agencies.rows,
    states: states.rows,
    naics: naics.rows,
    trend,
    avgAward: cnt > 0 ? obl / cnt : null,
  };
}

export { buildFilters };
