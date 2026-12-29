import { ctx, envelope, fail } from '@/lib/api';
import { cached, cacheKey } from '@/lib/cache';
import { categoryTop, USASPENDING } from '@/lib/usaspending';
import { stateSlice } from '@/lib/aggregate';
import { STATE_SOURCES, coverageSummary } from '@/lib/states';
import { toStateCode } from '@/lib/geo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
// USAspending aggregations are spiky; give the function room to retry.
export const maxDuration = 60;

export async function GET(req: Request) {
  try {
    const { filters, force } = ctx(req);
    const key = cacheKey(['states', filters]);

    const { data, fromCache, retrievedAt, stale } = await cached(key, undefined, async () => {
      const errors: { widget: string; message: string }[] = [];
      const includeFederal = filters.level !== 'state';
      const includeState = filters.level !== 'federal';

      const [fed, st] = await Promise.all([
        includeFederal ? categoryTop('state_territory', filters, { limit: 60 }).catch((e) => { errors.push({ widget: 'federal-states', message: String(e.message ?? e) }); return { rows: [], partial: false }; }) : Promise.resolve({ rows: [], partial: false }),
        includeState ? stateSlice(filters).catch((e) => { errors.push({ widget: 'state-connectors', message: String(e.message ?? e) }); return null; }) : Promise.resolve(null),
      ]);

      const federalByState = fed.rows
        .map((r) => ({ code: toStateCode(r.code ?? r.name), name: r.name, amount: r.amount }))
        .filter((r): r is { code: string; name: string; amount: number } => Boolean(r.code));

      const stateByCode = (st?.results ?? []).map((r) => ({
        code: r.connector.code,
        state: r.connector.source.state,
        obligations: r.totals.obligations,
        records: r.totals.records,
        smallBusiness: r.totals.smallBusinessObligations,
        smallBusinessLabel: r.totals.smallBusinessLabel,
        topVendor: r.vendors[0]?.name ?? null,
        topVendorAmount: r.vendors[0]?.amount ?? null,
        vendors: r.vendors.slice(0, 10),
        agencies: r.agencies.slice(0, 10),
        trend: r.trend,
        basis: r.connector.amountBasis,
        keywordZero: Boolean(r.baseline),
        baselineObligations: r.baseline?.obligations ?? null,
        baselineRecords: r.baseline?.records ?? null,
        portalUrl: r.connector.source.portalUrl,
        datasetName: r.connector.source.datasetName ?? null,
        apiEndpoint: r.connector.source.apiEndpoint ?? null,
      }));

      return { federalByState, stateByCode, keyword: st?.keyword ?? null, registry: STATE_SOURCES, coverage: coverageSummary(), errors };
    }, force);

    return envelope(data, { cdnSeconds: force ? 0 : 600,
      source: 'USAspending.gov + state open-data portals', sourceUrl: USASPENDING.url, fromCache, retrievedAt, stale, errors: data.errors,
      notes: [
        'Federal map values are place-of-performance obligations from USAspending.',
        `State-portal values come from ${data.coverage.live} integrated states only; the remaining ${data.coverage.manual} link to their official portal and contribute no data.`,
        'State datasets carry no NAICS codes — category intent is applied as a keyword match on each dataset’s description field.',
        'Do not compare state totals with each other or with federal totals as if coverage were equal.',
      ],
    });
  } catch (e) {
    return fail(e);
  }
}
