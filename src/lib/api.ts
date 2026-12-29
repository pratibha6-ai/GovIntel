import { NextResponse } from 'next/server';
import { parseFilters } from './filters';
import { UpstreamError } from './http';
import type { Filters, SourceMeta } from './types';

export interface RequestContext {
  filters: Filters;
  force: boolean;
  sp: URLSearchParams;
}

export function ctx(req: Request): RequestContext {
  const sp = new URL(req.url).searchParams;
  return { filters: parseFilters(sp), force: sp.get('refresh') === '1', sp };
}

/**
 * Wrap a payload with provenance metadata and sensible caching.
 *
 * `cdnSeconds` drives the shared-cache window. USAspending aggregations take
 * 20-30s when the API is degraded, and a per-lambda memory cache helps nobody
 * on a cold instance — so the CDN holds the response for every visitor and
 * `stale-while-revalidate` keeps serving it while a refresh happens behind the
 * scenes. Pass 0 (the Refresh button) to force a live round trip.
 */
export function envelope<T>(
  data: T,
  meta: Partial<SourceMeta> & { source: string; sourceUrl: string; cdnSeconds?: number },
): NextResponse {
  const { cdnSeconds = 600, ...rest } = meta;
  const cacheControl = cdnSeconds > 0
    ? `public, s-maxage=${cdnSeconds}, stale-while-revalidate=86400`
    : 'no-store';
  const full: SourceMeta = {
    retrievedAt: Date.now(),
    fromCache: false,
    notes: [],
    errors: [],
    ...rest,
  };
  if (full.stale) {
    full.notes = [
      'The live source did not respond in time, so the last successfully retrieved copy is shown. Use Refresh to retry.',
      ...(full.notes ?? []),
    ];
  }
  return NextResponse.json({ data, meta: full }, { headers: { 'Cache-Control': cacheControl } });
}

export function fail(e: unknown): NextResponse {
  if (e instanceof UpstreamError) {
    return NextResponse.json(
      { error: e.message, source: e.source, status: e.status, detail: e.detail ?? null },
      { status: e.status === 429 ? 429 : 502 },
    );
  }
  const msg = e instanceof Error ? e.message : 'Unexpected server error';
  return NextResponse.json({ error: msg }, { status: 500 });
}

/** Run a widget's loader, recording failures instead of collapsing the page. */
export async function settle<T>(
  widget: string,
  loader: () => Promise<T>,
  fallback: T,
  errors: { widget: string; message: string }[],
): Promise<T> {
  try {
    return await loader();
  } catch (e) {
    errors.push({ widget, message: e instanceof Error ? e.message : String(e) });
    return fallback;
  }
}
