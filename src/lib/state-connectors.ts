import { fetchJson } from './http';
import { STATE_SOURCE_BY_CODE, type StateSource } from './states';
import type { NamedAmount, AwardRow } from './types';

/**
 * Modular state connectors.
 *
 * Each state that publishes structured procurement data gets one implementation
 * of `StateConnector`. Adding a state = adding an entry to STATE_SOURCES plus a
 * connector here; nothing else in the app changes.
 *
 * Hard rules:
 *  - Aggregation happens UPSTREAM (SoQL $select/$group). Texas alone holds
 *    ~10.7M spend rows; we never pull raw rows to sum them in Node.
 *  - State datasets do NOT carry NAICS codes. Category intent is applied as a
 *    keyword match against the contract/solicitation description where the
 *    dataset supports it, and this is labelled in the UI.
 *  - Nothing is invented. A state without a dataset returns no rows.
 */
export interface StateQuery {
  fyStart: number;
  fyEnd: number;
  /** Optional free-text narrowing, e.g. "staff augmentation". */
  keyword?: string | null;
  vendor?: string | null;
  limit?: number;
}

export interface StateTotals {
  obligations: number;
  records: number;
  smallBusinessObligations: number | null;
  smallBusinessLabel: string | null;
}

export interface StateConnector {
  code: string;
  source: StateSource;
  /** What the money column actually measures - rendered next to every figure. */
  amountBasis: string;
  keywordField: string | null;
  totals(q: StateQuery): Promise<StateTotals>;
  trend(q: StateQuery): Promise<{ period: string; amount: number }[]>;
  vendors(q: StateQuery): Promise<NamedAmount[]>;
  agencies(q: StateQuery): Promise<NamedAmount[]>;
  records(q: StateQuery): Promise<AwardRow[]>;
}

const token = (): Record<string, string> => (process.env.SOCRATA_APP_TOKEN ? { 'X-App-Token': process.env.SOCRATA_APP_TOKEN } : {});

async function soql<T>(endpoint: string, params: Record<string, string>, source: string): Promise<T[]> {
  const qs = new URLSearchParams(params).toString();
  return fetchJson<T[]>(`${endpoint}?${qs}`, { source, headers: token() });
}

const n = (v: unknown): number => {
  const x = Number(v);
  return Number.isFinite(x) ? x : 0;
};

/** Escape single quotes for SoQL string literals. */
const lit = (s: string) => s.replace(/'/g, "''");

function keywordClause(field: string | null, keyword?: string | null): string {
  if (!field || !keyword) return '';
  return ` AND upper(${field}) like '%${lit(keyword.toUpperCase())}%'`;
}
function vendorClause(field: string, vendor?: string | null): string {
  if (!vendor) return '';
  return ` AND upper(${field}) like '%${lit(vendor.toUpperCase())}%'`;
}

// ---------------------------------------------------------------------------
// Texas - DIR cooperative contract sales
// ---------------------------------------------------------------------------
const texas = (source: StateSource): StateConnector => ({
  code: 'TX',
  source,
  amountBasis: 'Reported purchase amount against DIR cooperative contracts (actual spend, not contract ceiling).',
  keywordField: 'rfo_description',
  async totals(q) {
    const where = `fiscal_year between ${q.fyStart} and ${q.fyEnd}${keywordClause('rfo_description', q.keyword)}${vendorClause('vendor_name', q.vendor)}`;
    const [all, hub] = await Promise.all([
      soql<{ total: string; records: string }>(source.apiEndpoint!, { $select: 'sum(purchase_amount) as total, count(1) as records', $where: where }, 'Texas DIR'),
      soql<{ total: string }>(source.apiEndpoint!, { $select: 'sum(purchase_amount) as total', $where: `${where} AND vendor_hub_type IS NOT NULL AND vendor_hub_type != 'Non HUB'` }, 'Texas DIR'),
    ]);
    return {
      obligations: n(all[0]?.total),
      records: n(all[0]?.records),
      smallBusinessObligations: n(hub[0]?.total),
      smallBusinessLabel: 'HUB (Historically Underutilized Business) vendor spend',
    };
  },
  async trend(q) {
    const rows = await soql<{ fiscal_year: string; total: string }>(source.apiEndpoint!, {
      $select: 'fiscal_year, sum(purchase_amount) as total',
      $where: `fiscal_year between ${q.fyStart} and ${q.fyEnd}${keywordClause('rfo_description', q.keyword)}${vendorClause('vendor_name', q.vendor)}`,
      $group: 'fiscal_year', $order: 'fiscal_year',
    }, 'Texas DIR');
    return rows.map((r) => ({ period: `FY${r.fiscal_year}`, amount: n(r.total) }));
  },
  async vendors(q) {
    const rows = await soql<{ vendor_name: string; total: string; records: string }>(source.apiEndpoint!, {
      $select: 'vendor_name, sum(purchase_amount) as total, count(1) as records',
      $where: `fiscal_year between ${q.fyStart} and ${q.fyEnd}${keywordClause('rfo_description', q.keyword)}${vendorClause('vendor_name', q.vendor)}`,
      $group: 'vendor_name', $order: 'total desc', $limit: String(q.limit ?? 25),
    }, 'Texas DIR');
    return rows.filter((r) => r.vendor_name).map((r) => ({ name: r.vendor_name, amount: n(r.total), count: n(r.records) }));
  },
  async agencies(q) {
    const rows = await soql<{ customer_name: string; total: string; records: string }>(source.apiEndpoint!, {
      $select: 'customer_name, sum(purchase_amount) as total, count(1) as records',
      $where: `fiscal_year between ${q.fyStart} and ${q.fyEnd}${keywordClause('rfo_description', q.keyword)}`,
      $group: 'customer_name', $order: 'total desc', $limit: String(q.limit ?? 25),
    }, 'Texas DIR');
    return rows.filter((r) => r.customer_name).map((r) => ({ name: r.customer_name, amount: n(r.total), count: n(r.records) }));
  },
  async records(q) {
    const rows = await soql<Record<string, string>>(source.apiEndpoint!, {
      $select: 'contract_number, vendor_name, customer_name, rfo_description, purchase_amount, fiscal_year, purchase_month, vendor_hub_type',
      $where: `fiscal_year between ${q.fyStart} and ${q.fyEnd}${keywordClause('rfo_description', q.keyword)}${vendorClause('vendor_name', q.vendor)}`,
      $order: 'purchase_amount desc', $limit: String(q.limit ?? 50),
    }, 'Texas DIR');
    return rows.map((r) => ({
      awardId: r.contract_number ?? '—', internalId: null, recipient: r.vendor_name ?? 'Unknown',
      recipientUei: null, agency: r.customer_name ?? 'Unknown', subAgency: null,
      amount: n(r.purchase_amount), outlays: null, description: r.rfo_description ?? null,
      contractType: 'DIR cooperative purchase', naics: null, naicsDescription: null, psc: null,
      startDate: null, endDate: null, state: 'TX',
      setAside: r.vendor_hub_type && r.vendor_hub_type !== 'Non HUB' ? `HUB: ${r.vendor_hub_type}` : null,
      source: 'Texas DIR (state)', sourceUrl: source.apiDocs ?? source.portalUrl,
    }));
  },
});

// ---------------------------------------------------------------------------
// New York - public authority procurement report
// ---------------------------------------------------------------------------
const newYork = (source: StateSource): StateConnector => ({
  code: 'NY',
  source,
  amountBasis: 'Amount expended during the reporting fiscal year (actual spend). Contract ceiling is reported separately by the authority and is not summed here.',
  keywordField: 'procurement_description',
  async totals(q) {
    const where = `date_extract_y(fiscal_year_end_date) between ${q.fyStart} and ${q.fyEnd}${keywordClause('procurement_description', q.keyword)}${vendorClause('vendor_name', q.vendor)}`;
    const [all, mwbe] = await Promise.all([
      soql<{ total: string; records: string }>(source.apiEndpoint!, { $select: 'sum(amount_expended_for_fiscal_year) as total, count(1) as records', $where: where }, 'NY Open Data'),
      soql<{ total: string }>(source.apiEndpoint!, { $select: 'sum(amount_expended_for_fiscal_year) as total', $where: `${where} AND upper(vendor_is_a_mwbe) = 'Y'` }, 'NY Open Data'),
    ]);
    return { obligations: n(all[0]?.total), records: n(all[0]?.records), smallBusinessObligations: n(mwbe[0]?.total), smallBusinessLabel: 'MWBE-certified vendor spend' };
  },
  async trend(q) {
    const rows = await soql<{ fy: string; total: string }>(source.apiEndpoint!, {
      $select: 'date_extract_y(fiscal_year_end_date) as fy, sum(amount_expended_for_fiscal_year) as total',
      $where: `date_extract_y(fiscal_year_end_date) between ${q.fyStart} and ${q.fyEnd}${keywordClause('procurement_description', q.keyword)}${vendorClause('vendor_name', q.vendor)}`,
      $group: 'fy', $order: 'fy',
    }, 'NY Open Data');
    return rows.map((r) => ({ period: `FY${r.fy}`, amount: n(r.total) }));
  },
  async vendors(q) {
    const rows = await soql<{ vendor_name: string; total: string; records: string }>(source.apiEndpoint!, {
      $select: 'vendor_name, sum(amount_expended_for_fiscal_year) as total, count(1) as records',
      $where: `date_extract_y(fiscal_year_end_date) between ${q.fyStart} and ${q.fyEnd}${keywordClause('procurement_description', q.keyword)}${vendorClause('vendor_name', q.vendor)}`,
      $group: 'vendor_name', $order: 'total desc', $limit: String(q.limit ?? 25),
    }, 'NY Open Data');
    return rows.filter((r) => r.vendor_name).map((r) => ({ name: r.vendor_name, amount: n(r.total), count: n(r.records) }));
  },
  async agencies(q) {
    const rows = await soql<{ authority_name: string; total: string; records: string }>(source.apiEndpoint!, {
      $select: 'authority_name, sum(amount_expended_for_fiscal_year) as total, count(1) as records',
      $where: `date_extract_y(fiscal_year_end_date) between ${q.fyStart} and ${q.fyEnd}${keywordClause('procurement_description', q.keyword)}`,
      $group: 'authority_name', $order: 'total desc', $limit: String(q.limit ?? 25),
    }, 'NY Open Data');
    return rows.filter((r) => r.authority_name).map((r) => ({ name: r.authority_name, amount: n(r.total), count: n(r.records) }));
  },
  async records(q) {
    const rows = await soql<Record<string, string>>(source.apiEndpoint!, {
      $select: 'authority_name, vendor_name, procurement_description, type_of_procurement, award_date, contract_amount, amount_expended_for_fiscal_year, vendor_state, vendor_is_a_mwbe',
      $where: `date_extract_y(fiscal_year_end_date) between ${q.fyStart} and ${q.fyEnd}${keywordClause('procurement_description', q.keyword)}${vendorClause('vendor_name', q.vendor)}`,
      $order: 'amount_expended_for_fiscal_year desc', $limit: String(q.limit ?? 50),
    }, 'NY Open Data');
    return rows.map((r) => ({
      awardId: '—', internalId: null, recipient: r.vendor_name ?? 'Unknown', recipientUei: null,
      agency: r.authority_name ?? 'Unknown', subAgency: null,
      amount: n(r.amount_expended_for_fiscal_year), outlays: null,
      description: r.procurement_description ?? null, contractType: r.type_of_procurement ?? null,
      naics: null, naicsDescription: null, psc: null, startDate: r.award_date ?? null, endDate: null,
      state: 'NY', setAside: r.vendor_is_a_mwbe === 'Y' ? 'MWBE vendor' : null,
      source: 'NY Open Data (state authorities)', sourceUrl: source.apiDocs ?? source.portalUrl,
    }));
  },
});

// ---------------------------------------------------------------------------
// Washington - statewide master contract sales
// ---------------------------------------------------------------------------
const WA_SUM = 'sum(q1_sales_reported)+sum(q2_sales_reported)+sum(q3_sales_reported)+sum(q4_sales_reported)';
const washington = (source: StateSource): StateConnector => ({
  code: 'WA',
  source,
  amountBasis: 'Vendor-reported sales against Washington statewide master contracts, summed across the four reported quarters (calendar year).',
  keywordField: 'contract_title',
  async totals(q) {
    const where = `year between ${q.fyStart} and ${q.fyEnd}${keywordClause('contract_title', q.keyword)}${vendorClause('vendor_name', q.vendor)}`;
    const [all, sb] = await Promise.all([
      soql<{ total: string; records: string }>(source.apiEndpoint!, { $select: `${WA_SUM} as total, count(1) as records`, $where: where }, 'WA Open Data'),
      soql<{ total: string }>(source.apiEndpoint!, { $select: `${WA_SUM} as total`, $where: `${where} AND upper(small_business) = 'Y'` }, 'WA Open Data'),
    ]);
    return { obligations: n(all[0]?.total), records: n(all[0]?.records), smallBusinessObligations: n(sb[0]?.total), smallBusinessLabel: 'Sales reported by state-registered small businesses' };
  },
  async trend(q) {
    const rows = await soql<{ year: string; total: string }>(source.apiEndpoint!, {
      $select: `year, ${WA_SUM} as total`,
      $where: `year between ${q.fyStart} and ${q.fyEnd}${keywordClause('contract_title', q.keyword)}${vendorClause('vendor_name', q.vendor)}`,
      $group: 'year', $order: 'year',
    }, 'WA Open Data');
    return rows.map((r) => ({ period: `CY${r.year}`, amount: n(r.total) }));
  },
  async vendors(q) {
    const rows = await soql<{ vendor_name: string; total: string; records: string }>(source.apiEndpoint!, {
      $select: `vendor_name, ${WA_SUM} as total, count(1) as records`,
      $where: `year between ${q.fyStart} and ${q.fyEnd}${keywordClause('contract_title', q.keyword)}${vendorClause('vendor_name', q.vendor)}`,
      $group: 'vendor_name', $order: 'total desc', $limit: String(q.limit ?? 25),
    }, 'WA Open Data');
    return rows.filter((r) => r.vendor_name).map((r) => ({ name: r.vendor_name, amount: n(r.total), count: n(r.records) }));
  },
  async agencies(q) {
    const rows = await soql<{ customer_name: string; total: string; records: string }>(source.apiEndpoint!, {
      $select: `customer_name, ${WA_SUM} as total, count(1) as records`,
      $where: `year between ${q.fyStart} and ${q.fyEnd}${keywordClause('contract_title', q.keyword)}`,
      $group: 'customer_name', $order: 'total desc', $limit: String(q.limit ?? 25),
    }, 'WA Open Data');
    return rows.filter((r) => r.customer_name).map((r) => ({ name: r.customer_name, amount: n(r.total), count: n(r.records) }));
  },
  async records(q) {
    const rows = await soql<Record<string, string>>(source.apiEndpoint!, {
      $select: 'contract_number, contract_title, vendor_name, customer_name, year, q1_sales_reported, q2_sales_reported, q3_sales_reported, q4_sales_reported, small_business',
      $where: `year between ${q.fyStart} and ${q.fyEnd}${keywordClause('contract_title', q.keyword)}${vendorClause('vendor_name', q.vendor)}`,
      $limit: String(q.limit ?? 50),
    }, 'WA Open Data');
    return rows.map((r) => ({
      awardId: r.contract_number ?? '—', internalId: null, recipient: r.vendor_name ?? 'Unknown', recipientUei: null,
      agency: r.customer_name ?? 'Unknown', subAgency: null,
      amount: n(r.q1_sales_reported) + n(r.q2_sales_reported) + n(r.q3_sales_reported) + n(r.q4_sales_reported),
      outlays: null, description: r.contract_title ?? null, contractType: 'Statewide master contract',
      naics: null, naicsDescription: null, psc: null, startDate: r.year ? `${r.year}-01-01` : null, endDate: null,
      state: 'WA', setAside: r.small_business === 'Y' ? 'Small business (state-registered)' : null,
      source: 'WA Open Data (master contracts)', sourceUrl: source.apiDocs ?? source.portalUrl,
    }));
  },
});

// ---------------------------------------------------------------------------
// Delaware - statewide central contract spend
// ---------------------------------------------------------------------------
const delaware = (source: StateSource): StateConnector => ({
  code: 'DE',
  source,
  amountBasis: 'Monthly spend recorded against Delaware statewide central contracts.',
  keywordField: 'contract_description',
  async totals(q) {
    const where = `fiscal_year between ${q.fyStart} and ${q.fyEnd}${keywordClause('contract_description', q.keyword)}${vendorClause('vendor_name', q.vendor)}`;
    const rows = await soql<{ total: string; records: string }>(source.apiEndpoint!, { $select: 'sum(total_spend) as total, count(1) as records', $where: where }, 'Delaware Open Data');
    return { obligations: n(rows[0]?.total), records: n(rows[0]?.records), smallBusinessObligations: null, smallBusinessLabel: null };
  },
  async trend(q) {
    const rows = await soql<{ fiscal_year: string; total: string }>(source.apiEndpoint!, {
      $select: 'fiscal_year, sum(total_spend) as total',
      $where: `fiscal_year between ${q.fyStart} and ${q.fyEnd}${keywordClause('contract_description', q.keyword)}${vendorClause('vendor_name', q.vendor)}`,
      $group: 'fiscal_year', $order: 'fiscal_year',
    }, 'Delaware Open Data');
    return rows.map((r) => ({ period: `FY${r.fiscal_year}`, amount: n(r.total) }));
  },
  async vendors(q) {
    const rows = await soql<{ vendor_name: string; total: string; records: string }>(source.apiEndpoint!, {
      $select: 'vendor_name, sum(total_spend) as total, count(1) as records',
      $where: `fiscal_year between ${q.fyStart} and ${q.fyEnd}${keywordClause('contract_description', q.keyword)}${vendorClause('vendor_name', q.vendor)}`,
      $group: 'vendor_name', $order: 'total desc', $limit: String(q.limit ?? 25),
    }, 'Delaware Open Data');
    return rows.filter((r) => r.vendor_name).map((r) => ({ name: r.vendor_name, amount: n(r.total), count: n(r.records) }));
  },
  async agencies(q) {
    const rows = await soql<{ gss_gsa_agency: string; total: string; records: string }>(source.apiEndpoint!, {
      $select: 'gss_gsa_agency, sum(total_spend) as total, count(1) as records',
      $where: `fiscal_year between ${q.fyStart} and ${q.fyEnd}${keywordClause('contract_description', q.keyword)}`,
      $group: 'gss_gsa_agency', $order: 'total desc', $limit: String(q.limit ?? 25),
    }, 'Delaware Open Data');
    return rows.filter((r) => r.gss_gsa_agency).map((r) => ({ name: r.gss_gsa_agency, amount: n(r.total), count: n(r.records) }));
  },
  async records(q) {
    const rows = await soql<Record<string, string>>(source.apiEndpoint!, {
      $select: 'long_contract_number, contract_description, vendor_name, gss_gsa_agency, total_spend, fiscal_year, month_of_spend',
      $where: `fiscal_year between ${q.fyStart} and ${q.fyEnd}${keywordClause('contract_description', q.keyword)}${vendorClause('vendor_name', q.vendor)}`,
      $order: 'total_spend desc', $limit: String(q.limit ?? 50),
    }, 'Delaware Open Data');
    return rows.map((r) => ({
      awardId: r.long_contract_number ?? '—', internalId: null, recipient: r.vendor_name ?? 'Unknown', recipientUei: null,
      agency: r.gss_gsa_agency ?? 'Unknown', subAgency: null, amount: n(r.total_spend), outlays: null,
      description: r.contract_description ?? null, contractType: 'Statewide central contract',
      naics: null, naicsDescription: null, psc: null, startDate: null, endDate: null, state: 'DE',
      setAside: null, source: 'Delaware Open Data (central contracts)', sourceUrl: source.apiDocs ?? source.portalUrl,
    }));
  },
});

const BUILDERS: Record<string, (s: StateSource) => StateConnector> = { TX: texas, NY: newYork, WA: washington, DE: delaware };

export function getConnector(code: string): StateConnector | null {
  const src = STATE_SOURCE_BY_CODE[code];
  if (!src || src.integration !== 'live' || !src.apiEndpoint) return null;
  const build = BUILDERS[code];
  return build ? build(src) : null;
}

export function liveConnectors(codes?: string[]): StateConnector[] {
  const wanted = codes?.length ? codes : Object.keys(BUILDERS);
  return wanted.map(getConnector).filter((c): c is StateConnector => c !== null);
}
