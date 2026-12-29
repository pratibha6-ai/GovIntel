import { ctx, envelope, fail } from '@/lib/api';
import { cached, cacheKey } from '@/lib/cache';
import { categoryTop, overTime, totalObligations, awardCount, topTierAgencies, USASPENDING } from '@/lib/usaspending';
import { SMALL_BUSINESS_CODES } from '@/lib/naics-catalog';
import { safeDiv } from '@/lib/analytics';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
// USAspending aggregations are spiky; give the function room to retry.
export const maxDuration = 60;

export async function GET(req: Request) {
  try {
    const { filters, force, sp } = ctx(req);

    if (sp.get('list') === '1') {
      const { data, fromCache, retrievedAt, stale } = await cached(cacheKey(['agency-list']), 86400, () => topTierAgencies(), force);
      return envelope(data, { cdnSeconds: force ? 0 : 600, source: USASPENDING.name, sourceUrl: `${USASPENDING.url}api/v2/references/toptier_agencies/`, fromCache, retrievedAt, stale });
    }

    const agency = sp.get('agency');
    if (agency) {
      const scoped = { ...filters, agencies: [agency] };
      const key = cacheKey(['agency-detail', scoped, agency]);
      const { data, fromCache, retrievedAt, stale } = await cached(key, undefined, async () => {
        const [obl, cnt, vendors, naics, states, trend, sb, subs] = await Promise.all([
          totalObligations(scoped).catch(() => 0),
          awardCount(scoped).catch(() => 0),
          categoryTop('recipient', scoped, { limit: 25 }).catch(() => ({ rows: [], partial: false })),
          categoryTop('naics', scoped, { limit: 15 }).catch(() => ({ rows: [], partial: false })),
          categoryTop('state_territory', scoped, { limit: 60 }).catch(() => ({ rows: [], partial: false })),
          overTime(scoped, 'fiscal_year').catch(() => []),
          totalObligations(scoped, { set_aside_type_codes: SMALL_BUSINESS_CODES }).catch(() => 0),
          categoryTop('awarding_subagency', scoped, { limit: 15 }).catch(() => ({ rows: [], partial: false })),
        ]);
        return {
          agency, obligations: obl, awards: cnt, avgAward: cnt > 0 ? obl / cnt : null,
          vendors: vendors.rows, naics: naics.rows, states: states.rows, subAgencies: subs.rows, trend,
          setAsideObligations: sb, setAsideShare: safeDiv(sb, obl),
        };
      }, force);
      return envelope(data, { cdnSeconds: force ? 0 : 600, source: USASPENDING.name, sourceUrl: USASPENDING.url, fromCache, retrievedAt, stale,
        notes: ['Figures cover only awards matching your current NAICS / period / geography filters for this agency, not the agency’s entire budget.'] });
    }

    const key = cacheKey(['agency-ranking', filters]);
    const { data, fromCache, retrievedAt, stale } = await cached(key, undefined, async () => {
      const [page, total] = await Promise.all([
        categoryTop('awarding_agency', filters, { limit: 100 }),
        totalObligations(filters).catch(() => 0),
      ]);
      return {
        agencies: page.rows.map((a, i) => ({ rank: i + 1, name: a.name, amount: a.amount, share: total > 0 ? a.amount / total : null })),
        total, partial: page.partial,
      };
    }, force);

    return envelope(data, { cdnSeconds: force ? 0 : 600, source: USASPENDING.name, sourceUrl: USASPENDING.url, fromCache, retrievedAt, stale,
      notes: ['Agencies are awarding (not funding) organisations at the top tier.'] });
  } catch (e) {
    return fail(e);
  }
}
