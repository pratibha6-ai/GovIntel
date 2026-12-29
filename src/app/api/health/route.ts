import { envelope, fail } from '@/lib/api';
import { dbStatus } from '@/lib/db';
import { cacheStats } from '@/lib/cache';
import { samConfigured } from '@/lib/sam';
import { fetchJson } from '@/lib/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
// USAspending aggregations are spiky; give the function room to retry.
export const maxDuration = 60;

export async function GET() {
  try {
    const started = Date.now();
    let usaspending: { ok: boolean; ms: number; error?: string };
    try {
      const t = Date.now();
      await fetchJson<{ results: unknown[] }>('https://api.usaspending.gov/api/v2/references/naics/?filter=541511', { source: 'USAspending.gov', retries: 0, timeoutMs: 10000 });
      usaspending = { ok: true, ms: Date.now() - t };
    } catch (e) {
      usaspending = { ok: false, ms: Date.now() - started, error: (e as Error).message };
    }
    return envelope(
      {
      status: usaspending.ok ? 'ok' : 'degraded', usaspending, sam: { configured: samConfigured() }, database: await dbStatus(), cache: cacheStats(), checkedAt: new Date().toISOString() },
      { cdnSeconds: 0, source: 'GovIntel', sourceUrl: 'https://api.usaspending.gov/' },
    );
  } catch (e) {
    return fail(e);
  }
}
