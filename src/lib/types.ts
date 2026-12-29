export type GovLevel = 'federal' | 'state' | 'combined';

export interface Filters {
  level: GovLevel;
  categoryId: string;
  naics: string[];
  fyStart: number;
  fyEnd: number;
  dateFrom: string | null;
  dateTo: string | null;
  states: string[];
  agencies: string[];
  vendor: string | null;
  awardMin: number | null;
  awardMax: number | null;
  awardTypes: string[];
  setAsideOnly: boolean;
  keyword: string | null;
}

export interface SourceMeta {
  /** True when the live source failed and a cached copy is being served. */
  stale?: boolean;
  source: string;
  sourceUrl: string;
  retrievedAt: number;
  fromCache: boolean;
  /** Methodology / coverage caveats rendered next to the numbers. */
  notes: string[];
  errors: { widget: string; message: string }[];
}

export interface NamedAmount { name: string; amount: number; code?: string | null; id?: string | null; count?: number | null }

export interface TrendPoint { period: string; federal: number | null; state?: number | null }

export interface AwardRow {
  awardId: string;
  internalId: string | null;
  recipient: string;
  recipientUei: string | null;
  agency: string;
  subAgency: string | null;
  amount: number | null;
  outlays: number | null;
  description: string | null;
  contractType: string | null;
  naics: string | null;
  naicsDescription: string | null;
  psc: string | null;
  startDate: string | null;
  endDate: string | null;
  state: string | null;
  setAside: string | null;
  source: string;
  sourceUrl: string | null;
}

export interface Kpis {
  awardCount: number | null;
  obligations: number | null;
  uniqueVendors: number | null;
  uniqueVendorsPartial: boolean;
  uniqueAgencies: number | null;
  uniqueAgenciesPartial: boolean;
  setAsideObligations: number | null;
  setAsideShare: number | null;
  avgAward: number | null;
  topVendorShare: number | null;
  topVendorName: string | null;
  openOpportunities: number | null;
  opportunitiesConfigured: boolean;
}

export interface ApiEnvelope<T> {
  data: T;
  meta: SourceMeta;
}
