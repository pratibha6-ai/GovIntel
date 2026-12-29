import { ctx, envelope, fail, settle } from '@/lib/api';
import { cached, cacheKey } from '@/lib/cache';
import { categoryTop, USASPENDING } from '@/lib/usaspending';
import { vendorProfile, stateSlice } from '@/lib/aggregate';
import { totalObligations } from '@/lib/usaspending';
import { concentration } from '@/lib/analytics';
import type { NamedAmount } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
// USAspending aggregations are spiky; give the function room to retry.
export const maxDuration = 60;

export async function GET(req: Request) {
  try {
    const { filters, force, sp } = ctx(req);
    const compare = sp.get('compare');
    const profile = sp.get('profile');

    if (profile) {
      const key = cacheKey(['vendor-profile', filters, profile]);
      const { data, fromCache, retrievedAt, stale } = await cached(key, undefined, () => vendorProfile(filters, profile), force);
      return envelope(data, { cdnSeconds: force ? 0 : 600, source: USASPENDING.name, sourceUrl: USASPENDING.url, fromCache, retrievedAt, stale,
        notes: ['Vendor matching uses USAspending recipient_search_text, which matches on recipient name and may group differently-registered affiliates.'] });
    }

    if (compare) {
      const names = compare.split('|').map((s) => s.trim()).filter(Boolean).slice(0, 5);
      const key = cacheKey(['vendor-compare', filters, names]);
      const { data, fromCache, retrievedAt, stale } = await cached(key, undefined, async () => Promise.all(names.map((n) => vendorProfile(filters, n))), force);
      return envelope(data, { cdnSeconds: force ? 0 : 600, source: USASPENDING.name, sourceUrl: USASPENDING.url, fromCache, retrievedAt, stale,
        notes: ['All compared vendors use the identical filter slice, so figures are directly comparable with each other.'] });
    }

    const key = cacheKey(['vendor-ranking', filters]);
    const { data, fromCache, retrievedAt, stale } = await cached(key, undefined, async () => {
      const errors: { widget: string; message: string }[] = [];
      const includeFederal = filters.level !== 'state';
      const includeState = filters.level !== 'federal';

      const [page, total, states] = await Promise.all([
        includeFederal ? settle('ranking', () => categoryTop('recipient', filters, { limit: 100, maxPages: 3 }), { rows: [], partial: false }, errors) : Promise.resolve({ rows: [] as NamedAmount[], partial: false }),
        includeFederal ? settle('total', () => totalObligations(filters), 0, errors) : Promise.resolve(0),
        includeState ? settle('state', () => stateSlice(filters), null, errors) : Promise.resolve(null),
      ]);

      const merged = new Map<string, NamedAmount & { federal: number; state: number }>();
      for (const v of page.rows) merged.set(v.name.toUpperCase(), { ...v, federal: v.amount, state: 0 });
      let stateTotal = 0;
      if (states) {
        for (const r of states.results) {
          stateTotal += r.totals.obligations;
          for (const v of r.vendors) {
            const k = v.name.toUpperCase();
            const prev = merged.get(k);
            if (prev) { prev.amount += v.amount; prev.state += v.amount; }
            else merged.set(k, { ...v, federal: 0, state: v.amount });
          }
        }
      }

      const rows = [...merged.values()].sort((a, b) => b.amount - a.amount);
      const grand = total + stateTotal;
      const ranked = rows.map((r, i) => ({
        rank: i + 1,
        name: r.name,
        amount: r.amount,
        federal: r.federal,
        state: r.state,
        contracts: r.count ?? null,
        share: grand > 0 ? r.amount / grand : null,
      }));

      return { vendors: ranked, total: grand, concentration: concentration({ top: rows, total: grand, partial: page.partial }), errors };
    }, force);

    return envelope(data, { cdnSeconds: force ? 0 : 600,
      source: filters.level === 'state' ? 'State open-data portals' : USASPENDING.name,
      sourceUrl: USASPENDING.url, fromCache, retrievedAt, stale, errors: data.errors,
      notes: [
        'Market share is the vendor’s obligations divided by total obligations for the SELECTED SLICE only (chosen NAICS codes, years, agencies, geography) — not the whole government market.',
        'Recipients are grouped by the name reported in federal source systems; parent/subsidiary rollups are not applied.',
        'These are prime-award recipients. Subcontractors are not represented.',
      ],
    });
  } catch (e) {
    return fail(e);
  }
}
