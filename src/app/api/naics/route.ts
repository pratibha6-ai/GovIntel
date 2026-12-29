import { ctx, envelope, fail } from '@/lib/api';
import { cached, cacheKey } from '@/lib/cache';
import { naicsSearch, USASPENDING } from '@/lib/usaspending';
import { compareNaics } from '@/lib/aggregate';
import { CATEGORIES } from '@/lib/naics-catalog';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
// USAspending aggregations are spiky; give the function room to retry.
export const maxDuration = 60;

export async function GET(req: Request) {
  try {
    const { filters, force, sp } = ctx(req);
    const q = sp.get('q');

    if (sp.get('compare') === '1') {
      const key = cacheKey(['naics-compare', filters]);
      const { data, fromCache, retrievedAt, stale } = await cached(key, undefined, () => compareNaics(filters), force);
      return envelope(data, { cdnSeconds: force ? 0 : 600, source: USASPENDING.name, sourceUrl: USASPENDING.url, fromCache, retrievedAt, stale,
        notes: ['Each code is queried independently with the same period/geography filters, so codes can overlap on the same award only if the award is recoded — awards are not double counted within a single code.'] });
    }

    const key = cacheKey(['naics-search', q ?? '']);
    const { data, fromCache, retrievedAt, stale } = await cached(key, 86400, () => naicsSearch(q ?? undefined), force);
    return envelope({ results: data, categories: CATEGORIES }, {
      source: `${USASPENDING.name} NAICS reference`, sourceUrl: `${USASPENDING.url}api/v2/references/naics/`, fromCache, retrievedAt, stale,
      notes: ['Search queries the official NAICS registry served by USAspending. Category→code mappings in GovIntel are suggestions, not official classifications.'] });
  } catch (e) {
    return fail(e);
  }
}
