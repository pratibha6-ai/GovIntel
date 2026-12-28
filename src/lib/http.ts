export class UpstreamError extends Error {
  constructor(message: string, readonly status: number, readonly source: string, readonly detail?: string) {
    super(message);
    this.name = 'UpstreamError';
  }
}

const TIMEOUT = Number(process.env.UPSTREAM_TIMEOUT_MS ?? 25000);

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

interface Opts {
  method?: 'GET' | 'POST';
  body?: unknown;
  headers?: Record<string, string>;
  /** Label used in error messages and the data-provenance panel. */
  source: string;
  retries?: number;
  timeoutMs?: number;
}

/**
 * JSON fetch with timeout, bounded retries and rate-limit awareness.
 * Retries on 429/5xx/network errors with exponential backoff + jitter.
 */
export async function fetchJson<T>(url: string, opts: Opts): Promise<T> {
  const { method = 'GET', body, headers = {}, source, retries = 2, timeoutMs = TIMEOUT } = opts;
  let lastErr: unknown;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        method,
        headers: {
          Accept: 'application/json',
          'User-Agent': 'GovIntel/1.0 (open-source procurement analytics)',
          ...(body ? { 'Content-Type': 'application/json' } : {}),
          ...headers,
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: ctrl.signal,
        cache: 'no-store',
      });

      if (res.status === 429 || res.status >= 500) {
        const retryAfter = Number(res.headers.get('retry-after'));
        if (attempt < retries) {
          const wait = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 400 * 2 ** attempt + Math.random() * 250;
          await sleep(Math.min(wait, 8000));
          continue;
        }
        throw new UpstreamError(
          res.status === 429 ? `${source} rate limit reached` : `${source} is temporarily unavailable`,
          res.status,
          source,
          (await res.text().catch(() => '')).slice(0, 300),
        );
      }

      if (!res.ok) {
        const detail = (await res.text().catch(() => '')).slice(0, 400);
        throw new UpstreamError(`${source} rejected the request (HTTP ${res.status})`, res.status, source, detail);
      }

      return (await res.json()) as T;
    } catch (err) {
      lastErr = err;
      if (err instanceof UpstreamError) throw err;
      const aborted = err instanceof Error && err.name === 'AbortError';
      if (attempt < retries && !aborted) {
        await sleep(400 * 2 ** attempt + Math.random() * 250);
        continue;
      }
      if (aborted) throw new UpstreamError(`${source} timed out after ${timeoutMs} ms`, 504, source);
      throw new UpstreamError(`${source} request failed: ${(err as Error).message}`, 502, source);
    } finally {
      clearTimeout(timer);
    }
  }
  throw new UpstreamError(`${source} request failed`, 502, source, String(lastErr));
}
