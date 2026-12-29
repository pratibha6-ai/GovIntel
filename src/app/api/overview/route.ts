import { ctx, envelope, fail } from '@/lib/api';
import { cached, cacheKey } from '@/lib/cache';
import { buildOverview } from '@/lib/aggregate';
import { USASPENDING } from '@/lib/usaspending';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
// USAspending aggregations are spiky; give the function room to retry.
export const maxDuration = 60;

export async function GET(req: Request) {
  try {
    const { filters, force } = ctx(req);
    const key = cacheKey(['overview', filters]);
    const { data, fromCache, retrievedAt, stale } = await cached(key, undefined, () => buildOverview(filters), force);

    const notes = [
      'Totals are TRANSACTION OBLIGATIONS recorded inside the selected period — not contract ceiling values and not the sum of award lifetime totals.',
      'Award count is the number of distinct awards with activity in the period, from USAspending spending_by_award_count.',
    ];
    if (filters.level !== 'federal') {
      notes.push('Federal and state series are shown separately: state coverage is partial and the two are not directly comparable.');
    }
    if (data.kpis.uniqueVendorsPartial) {
      notes.push('More recipients exist upstream than were retrieved; vendor counts shown are a floor and marked with “+”.');
    }

    return envelope(data, {
      source: filters.level === 'state' ? 'State open-data portals' : USASPENDING.name,
      sourceUrl: USASPENDING.url,
      fromCache,
      retrievedAt,
      stale,
      notes,
      errors: data.errors,
    });
  } catch (e) {
    return fail(e);
  }
}
