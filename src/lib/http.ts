export class UpstreamError extends Error {
  constructor(message: string, readonly status: number, readonly source: string, readonly detail?: string) {
    super(message);
    this.name = 'UpstreamError';
  }
}

/** Total wall-clock budget for one logical request, across all attempts. */
const TOTAL_BUDGET = Number(process.env.UPSTREAM_TIMEOUT_MS ?? 30000);
/**
 * Cap for a single attempt. USAspending latency is spiky: a request that stalls
 * past ~12s is usually a bad roll of the dice rather than a slow query, and a
 * fresh connection beats waiting. Spending the whole budget on one attempt means
 * one unlucky request blanks the widget.
 */
const ATTEMPT_CAP = Number(process.env.UPSTREAM_ATTEMPT_MS ?? 12000);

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
  /** Total budget across attempts, not per attempt. */
  timeoutMs?: number;
  /** Per-attempt ceiling; defaults to UPSTREAM_ATTEMPT_MS. */
  attemptMs?: number;
}

/**
 * JSON fetch with a total time budget, bounded retries and rate-limit awareness.
 * Retries on 429, 5xx, network errors AND timeouts, with exponential backoff
 * plus jitter, never exceeding the overall deadline.
 */
export async function fetchJson<T>(url: string, opts: Opts): Promise<T> {
  const {
    method = 'GET',
    body,
    headers = {},
    source,
    retries = 2,
    timeoutMs = TOTAL_BUDGET,
    attemptMs = ATTEMPT_CAP,
  } = opts;

  const deadline = Date.now() + timeoutMs;
  let timedOut = false;
  let lastErr: unknown;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const remaining = deadline - Date.now();
    // Not enough time left to be worth another round trip.
    if (remaining < 1200) break;

    const thisAttempt = Math.min(remaining, attemptMs);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), thisAttempt);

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
        const wait = Number.isFinite(retryAfter) && retryAfter > 0
          ? retryAfter * 1000
          : 400 * 2 ** attempt + Math.random() * 250;
        if (attempt < retries && deadline - Date.now() > wait + 1200) {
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
      if (aborted) timedOut = true;

      // Retry timeouts too — that is the whole point of a per-attempt cap.
      const backoff = 300 * 2 ** attempt + Math.random() * 250;
      if (attempt < retries && deadline - Date.now() > backoff + 1200) {
        await sleep(backoff);
        continue;
      }

      if (aborted) throw new UpstreamError(`${source} timed out after ${timeoutMs} ms`, 504, source);
      throw new UpstreamError(`${source} request failed: ${(err as Error).message}`, 502, source);
    } finally {
      clearTimeout(timer);
    }
  }

  if (timedOut) throw new UpstreamError(`${source} timed out after ${timeoutMs} ms`, 504, source);
  throw new UpstreamError(`${source} request failed`, 502, source, String(lastErr));
}
