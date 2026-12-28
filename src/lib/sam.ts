import { fetchJson } from './http';

/**
 * SAM.gov Contract Opportunities (active solicitations).
 *
 * Deliberately kept SEPARATE from award analysis: a solicitation is a future
 * buying intent, an award is money already obligated. Mixing them would
 * overstate both. Requires a free api.data.gov key; without one every endpoint
 * reports `configured: false` and the UI says so rather than inventing rows.
 */
const BASE = 'https://api.sam.gov/opportunities/v2/search';

export interface Opportunity {
  noticeId: string;
  title: string;
  solicitationNumber: string | null;
  agency: string | null;
  noticeType: string | null;
  postedDate: string | null;
  responseDeadline: string | null;
  naics: string | null;
  setAside: string | null;
  state: string | null;
  link: string | null;
}

export interface OpportunityResult {
  configured: boolean;
  total: number | null;
  items: Opportunity[];
  error: string | null;
  /** Steps shown in the UI when the key is missing. */
  setupHint?: string;
}

export const SAM_SETUP_HINT =
  'Create a free key at https://api.data.gov/signup/, sign in to SAM.gov, open Account Details, and generate/link the key. Then set SAM_API_KEY in your environment.';

export function samConfigured(): boolean {
  return Boolean(process.env.SAM_API_KEY);
}

const mmddyyyy = (d: Date) =>
  `${String(d.getUTCMonth() + 1).padStart(2, '0')}/${String(d.getUTCDate()).padStart(2, '0')}/${d.getUTCFullYear()}`;

interface SamResponse {
  totalRecords?: number;
  opportunitiesData?: Record<string, unknown>[];
}

export async function searchOpportunities(opts: {
  naics?: string[];
  states?: string[];
  days?: number;
  limit?: number;
  setAsideOnly?: boolean;
}): Promise<OpportunityResult> {
  if (!samConfigured()) {
    return { configured: false, total: null, items: [], error: null, setupHint: SAM_SETUP_HINT };
  }

  const days = Math.min(opts.days ?? 90, 364); // API caps the window at one year
  const to = new Date();
  const from = new Date(to.getTime() - days * 86400000);

  // The public API accepts a single NAICS per call, so query the selected codes
  // in parallel and merge (deduplicating by noticeId).
  const codes = opts.naics?.length ? opts.naics.slice(0, 5) : [undefined];
  const limit = Math.min(opts.limit ?? 25, 100);

  try {
    const batches = await Promise.all(
      codes.map(async (code) => {
        const params = new URLSearchParams({
          api_key: process.env.SAM_API_KEY!,
          postedFrom: mmddyyyy(from),
          postedTo: mmddyyyy(to),
          limit: String(limit),
          offset: '0',
        });
        if (code) params.set('ncode', code);
        if (opts.states?.length === 1) params.set('state', opts.states[0]);
        const res = await fetchJson<SamResponse>(`${BASE}?${params.toString()}`, { source: 'SAM.gov', retries: 1 });
        return res;
      }),
    );

    const seen = new Set<string>();
    const items: Opportunity[] = [];
    let total = 0;
    for (const b of batches) {
      total += b.totalRecords ?? 0;
      for (const raw of b.opportunitiesData ?? []) {
        const id = String(raw.noticeId ?? '');
        if (!id || seen.has(id)) continue;
        seen.add(id);
        const pop = raw.placeOfPerformance as { state?: { code?: string } } | undefined;
        items.push({
          noticeId: id,
          title: String(raw.title ?? 'Untitled opportunity'),
          solicitationNumber: (raw.solicitationNumber as string) ?? null,
          agency: (raw.fullParentPathName as string) ?? null,
          noticeType: (raw.type as string) ?? null,
          postedDate: (raw.postedDate as string) ?? null,
          responseDeadline: (raw.responseDeadLine as string) ?? null,
          naics: (raw.naicsCode as string) ?? null,
          setAside: (raw.typeOfSetAsideDescription as string) ?? (raw.typeOfSetAside as string) ?? null,
          state: pop?.state?.code ?? null,
          link: (raw.uiLink as string) ?? null,
        });
      }
    }

    items.sort((a, b) => (b.postedDate ?? '').localeCompare(a.postedDate ?? ''));
    const filtered = opts.setAsideOnly ? items.filter((i) => i.setAside) : items;
    return { configured: true, total, items: filtered.slice(0, limit), error: null };
  } catch (e) {
    return { configured: true, total: null, items: [], error: (e as Error).message };
  }
}
