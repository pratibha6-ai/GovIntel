import { ctx, fail } from '@/lib/api';
import { awardSearch } from '@/lib/usaspending';
import { liveConnectors } from '@/lib/state-connectors';
import { stateKeywordFor } from '@/lib/aggregate';
import { filterChips } from '@/lib/filters';
import type { AwardRow } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
// USAspending aggregations are spiky; give the function room to retry.
export const maxDuration = 60;

const HEADERS = ['Award ID','Contract Title','Vendor','Vendor UEI','Agency','Sub Agency','NAICS','NAICS Description','PSC','Award Amount (award life)','Total Outlays','Contract Type','Set Aside','Start Date','End Date','State','Source','Official Link'];

const esc = (v: unknown): string => {
  if (v === null || v === undefined) return '';
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const toRow = (r: AwardRow) => [r.awardId, r.description, r.recipient, r.recipientUei, r.agency, r.subAgency, r.naics, r.naicsDescription, r.psc, r.amount, r.outlays, r.contractType, r.setAside, r.startDate, r.endDate, r.state, r.source, r.sourceUrl].map(esc).join(',');

export async function GET(req: Request) {
  try {
    const { filters, sp } = ctx(req);
    const max = Math.min(2000, Math.max(25, Number(sp.get('max') ?? 500)));
    const rows: AwardRow[] = [];

    if (filters.level === 'state') {
      const conns = liveConnectors(filters.states.length ? filters.states : undefined);
      const keyword = stateKeywordFor(filters);
      const batches = await Promise.all(conns.map((c) => c.records({ fyStart: Math.min(filters.fyStart, filters.fyEnd), fyEnd: Math.max(filters.fyStart, filters.fyEnd), keyword, vendor: filters.vendor, limit: Math.min(max, 1000) }).catch(() => [])));
      rows.push(...batches.flat());
    } else {
      const perPage = 100;
      for (let page = 1; rows.length < max; page++) {
        const res = await awardSearch(filters, { page, limit: perPage });
        rows.push(...res.rows);
        if (!res.hasNext || page >= 20) break;
      }
    }

    const chips = filterChips(filters).map((c) => c.label).join('; ');
    const preamble = [
      `# GovIntel export — generated ${new Date().toISOString()}`,
      `# Filters: ${chips}`,
      `# Source: ${filters.level === 'state' ? 'State open-data portals' : 'USAspending.gov award search API'}`,
      '# Award Amount is the award lifetime obligated total as published by the source; do not sum it to measure spending within the selected period.',
    ].join('\n');

    const csv = [preamble, HEADERS.join(','), ...rows.slice(0, max).map(toRow)].join('\n');
    return new Response(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="govintel-${filters.categoryId}-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  } catch (e) {
    return fail(e);
  }
}
