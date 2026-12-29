import { ctx, envelope, fail } from '@/lib/api';
import { cached, cacheKey } from '@/lib/cache';
import { searchOpportunities, samConfigured, SAM_SETUP_HINT } from '@/lib/sam';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
// USAspending aggregations are spiky; give the function room to retry.
export const maxDuration = 60;

export async function GET(req: Request) {
  try {
    const { filters, force, sp } = ctx(req);
    const days = Math.min(365, Math.max(1, Number(sp.get('days') ?? 90)));

    if (!samConfigured()) {
      return envelope(
        { configured: false, total: null, items: [], error: null, setupHint: SAM_SETUP_HINT },
        { source: 'SAM.gov Contract Opportunities', sourceUrl: 'https://open.gsa.gov/api/get-opportunities-public-api/',
          notes: ['SAM_API_KEY is not set, so no opportunity data is retrieved. Nothing is shown in its place.'] },
      );
    }

    const key = cacheKey(['opportunities', filters.naics, filters.states, days, filters.setAsideOnly]);
    const { data, fromCache, retrievedAt, stale } = await cached(key, 900, () =>
      searchOpportunities({ naics: filters.naics, states: filters.states, days, limit: 50, setAsideOnly: filters.setAsideOnly }), force);

    return envelope(data, { cdnSeconds: force ? 0 : 600,
      source: 'SAM.gov Contract Opportunities', sourceUrl: 'https://open.gsa.gov/api/get-opportunities-public-api/',
      fromCache, retrievedAt, stale,
      notes: [
        'Solicitations are future buying intent and are deliberately NOT combined with award analytics.',
        'The public API accepts one NAICS per request; up to five selected codes are queried and merged.',
        'An award’s end date is not evidence of a recompete — only posted solicitations appear here.',
      ],
    });
  } catch (e) {
    return fail(e);
  }
}
