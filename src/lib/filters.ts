import { CATEGORY_BY_ID, DEFAULT_CATEGORY, CONTRACT_TYPES } from './naics-catalog';
import type { Filters, GovLevel } from './types';

/** USAspending search cannot go earlier than this (documented API limit). */
export const MIN_SEARCH_DATE = '2007-10-01';

export function currentFiscalYear(d = new Date()): number {
  return d.getUTCMonth() >= 9 ? d.getUTCFullYear() + 1 : d.getUTCFullYear();
}

/** The most recent fiscal year that has fully completed. */
export function latestCompleteFiscalYear(d = new Date()): number {
  return currentFiscalYear(d) - 1;
}

export function fyToRange(fy: number): { start_date: string; end_date: string } {
  return { start_date: `${fy - 1}-10-01`, end_date: `${fy}-09-30` };
}

export function defaultFilters(): Filters {
  const end = latestCompleteFiscalYear();
  return {
    level: 'federal',
    categoryId: DEFAULT_CATEGORY,
    naics: CATEGORY_BY_ID[DEFAULT_CATEGORY].codes.map((c) => c.code),
    fyStart: end - 2,
    fyEnd: end,
    dateFrom: null,
    dateTo: null,
    states: [],
    agencies: [],
    vendor: null,
    awardMin: null,
    awardMax: null,
    awardTypes: CONTRACT_TYPES.map((c) => c.code),
    setAsideOnly: false,
    keyword: null,
  };
}

const list = (v: string | null): string[] => (v ? v.split(',').map((s) => s.trim()).filter(Boolean) : []);
const numOrNull = (v: string | null): number | null => {
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

export function parseFilters(sp: URLSearchParams): Filters {
  const d = defaultFilters();
  const level = (sp.get('level') as GovLevel) ?? d.level;
  const categoryId = sp.get('category') ?? d.categoryId;
  const naicsParam = list(sp.get('naics'));
  const category = CATEGORY_BY_ID[categoryId];

  return {
    level: ['federal', 'state', 'combined'].includes(level) ? level : 'federal',
    categoryId: category ? categoryId : d.categoryId,
    // Explicit codes always win; otherwise fall back to the category's mapping.
    naics: naicsParam.length ? naicsParam : category ? category.codes.map((c) => c.code) : d.naics,
    fyStart: numOrNull(sp.get('fyStart')) ?? d.fyStart,
    fyEnd: numOrNull(sp.get('fyEnd')) ?? d.fyEnd,
    dateFrom: sp.get('dateFrom'),
    dateTo: sp.get('dateTo'),
    states: list(sp.get('states')),
    agencies: list(sp.get('agencies')),
    vendor: sp.get('vendor'),
    awardMin: numOrNull(sp.get('awardMin')),
    awardMax: numOrNull(sp.get('awardMax')),
    awardTypes: list(sp.get('awardTypes')).length ? list(sp.get('awardTypes')) : d.awardTypes,
    setAsideOnly: sp.get('setAside') === '1',
    keyword: sp.get('keyword'),
  };
}

export function serializeFilters(f: Filters): string {
  const d = defaultFilters();
  const p = new URLSearchParams();
  if (f.level !== d.level) p.set('level', f.level);
  if (f.categoryId !== d.categoryId) p.set('category', f.categoryId);
  const catCodes = CATEGORY_BY_ID[f.categoryId]?.codes.map((c) => c.code) ?? [];
  if (f.naics.join(',') !== catCodes.join(',')) p.set('naics', f.naics.join(','));
  if (f.fyStart !== d.fyStart) p.set('fyStart', String(f.fyStart));
  if (f.fyEnd !== d.fyEnd) p.set('fyEnd', String(f.fyEnd));
  if (f.dateFrom) p.set('dateFrom', f.dateFrom);
  if (f.dateTo) p.set('dateTo', f.dateTo);
  if (f.states.length) p.set('states', f.states.join(','));
  if (f.agencies.length) p.set('agencies', f.agencies.join(','));
  if (f.vendor) p.set('vendor', f.vendor);
  if (f.awardMin !== null) p.set('awardMin', String(f.awardMin));
  if (f.awardMax !== null) p.set('awardMax', String(f.awardMax));
  if (f.awardTypes.join(',') !== d.awardTypes.join(',')) p.set('awardTypes', f.awardTypes.join(','));
  if (f.setAsideOnly) p.set('setAside', '1');
  if (f.keyword) p.set('keyword', f.keyword);
  return p.toString();
}

/** Human-readable chips for the active-filter summary bar. */
export function filterChips(f: Filters): { key: string; label: string }[] {
  const chips: { key: string; label: string }[] = [];
  const cat = CATEGORY_BY_ID[f.categoryId];
  if (cat) chips.push({ key: 'category', label: cat.name });
  chips.push({ key: 'naics', label: f.naics.length ? `${f.naics.length} NAICS code${f.naics.length > 1 ? 's' : ''}` : 'All NAICS' });
  chips.push({ key: 'fy', label: f.dateFrom || f.dateTo ? `${f.dateFrom ?? '…'} → ${f.dateTo ?? '…'}` : `FY${f.fyStart}–FY${f.fyEnd}` });
  if (f.states.length) chips.push({ key: 'states', label: `${f.states.length} state${f.states.length > 1 ? 's' : ''}` });
  if (f.agencies.length) chips.push({ key: 'agencies', label: `${f.agencies.length} agenc${f.agencies.length > 1 ? 'ies' : 'y'}` });
  if (f.vendor) chips.push({ key: 'vendor', label: `Vendor: ${f.vendor}` });
  if (f.awardMin !== null || f.awardMax !== null) chips.push({ key: 'amount', label: `Value ${f.awardMin ?? 0}–${f.awardMax ?? '∞'}` });
  if (f.setAsideOnly) chips.push({ key: 'setAside', label: 'Small-business set-asides only' });
  if (f.keyword) chips.push({ key: 'keyword', label: `"${f.keyword}"` });
  if (f.level !== 'federal') chips.push({ key: 'level', label: f.level === 'state' ? 'State data' : 'Federal + State' });
  return chips;
}
