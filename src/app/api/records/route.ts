import { ctx, envelope, fail } from '@/lib/api';
import { cached, cacheKey } from '@/lib/cache';
import { awardSearch, USASPENDING } from '@/lib/usaspending';
import { liveConnectors } from '@/lib/state-connectors';
import { stateKeywordFor } from '@/lib/aggregate';
import type { AwardRow } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
// USAspending aggregations are spiky; give the function room to retry.
export const maxDuration = 60;

const SORTABLE: Record<string, string> = {
  amount: 'Award Amount', recipient: 'Recipient Name', agency: 'Awarding Agency',
  startDate: 'Start Date', endDate: 'End Date', awardId: 'Award ID',
};

export async function GET(req: Request) {
  try {
    const { filters, force, sp } = ctx(req);
    const page = Math.max(1, Number(sp.get('page') ?? 1));
    const limit = Math.min(100, Math.max(5, Number(sp.get('limit') ?? 25)));
    const sortKey = sp.get('sort') ?? 'amount';
    const order = (sp.get('order') ?? 'desc') as 'asc' | 'desc';
    const sort = SORTABLE[sortKey] ?? 'Award Amount';

    const key = cacheKey(['records', filters, page, limit, sort, order]);
    const { data, fromCache, retrievedAt, stale } = await cached(key, undefined, async () => {
      if (filters.level === 'state') {
        const conns = liveConnectors(filters.states.length ? filters.states : undefined);
        const keyword = stateKeywordFor(filters);
        const batches = await Promise.all(
          conns.map((c) => c.records({ fyStart: Math.min(filters.fyStart, filters.fyEnd), fyEnd: Math.max(filters.fyStart, filters.fyEnd), keyword, vendor: filters.vendor, limit }).catch(() => [] as AwardRow[])),
        );
        const rows = batches.flat().sort((a, b) => (b.amount ?? 0) - (a.amount ?? 0)).slice(0, limit);
        return { rows, hasNext: false, page, limit };
      }
      const res = await awardSearch(filters, { page, limit, sort, order });
      return { rows: res.rows, hasNext: res.hasNext, page, limit };
    }, force);

    return envelope(data, { cdnSeconds: force ? 0 : 600,
      source: filters.level === 'state' ? 'State open-data portals' : USASPENDING.name,
      sourceUrl: USASPENDING.url, fromCache, retrievedAt, stale,
      notes: [
        'Award Amount is the award’s obligated total over its life, as reported by the source system. Do NOT sum this column to measure spending inside the selected period.',
        'Blank cells mean the source did not publish that field — nothing is inferred or filled in.',
        'Every row links back to its official government record.',
      ],
    });
  } catch (e) {
    return fail(e);
  }
}
