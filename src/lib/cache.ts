import { dbQuery, dbConfigured } from './db';

interface Entry { value: unknown; expires: number; storedAt: number }

/** Per-instance memory cache. On Vercel each lambda keeps its own copy. */
const mem = new Map<string, Entry>();
const MAX_KEYS = 400;
const DEFAULT_TTL = Number(process.env.CACHE_TTL_SECONDS ?? 1800);

/**
 * How long an expired entry is still worth serving when the upstream API fails.
 * Procurement data moves daily at best, so six-hour-old obligations beat an
 * empty tile — provided the response says plainly that it is stale.
 */
const STALE_GRACE_MS = Number(process.env.CACHE_STALE_GRACE_SECONDS ?? 21600) * 1000;

function prune() {
  const now = Date.now();
  // Expired entries are deliberately kept until the grace window closes so they
  // remain available as a fallback.
  for (const [k, v] of mem) if (v.storedAt + STALE_GRACE_MS < now) mem.delete(k);
  if (mem.size > MAX_KEYS) {
    const sorted = [...mem.entries()].sort((a, b) => a[1].storedAt - b[1].storedAt);
    for (let i = 0; i < sorted.length - MAX_KEYS; i++) mem.delete(sorted[i][0]);
  }
}

export function cacheKey(parts: unknown): string {
  const json = JSON.stringify(parts);
  let h = 5381;
  for (let i = 0; i < json.length; i++) h = ((h << 5) + h + json.charCodeAt(i)) | 0;
  return `v1:${(h >>> 0).toString(36)}:${json.length}`;
}

const dbCacheOn = () => dbConfigured() && process.env.DB_CACHE_ENABLED !== 'false';

export interface Cached<T> { data: T; fromCache: boolean; retrievedAt: number; stale: boolean }

/** TTL in seconds, or a function of the loaded payload (so a partially failed
 *  response can be cached briefly instead of for the full window). */
export type Ttl<T> = number | ((data: T) => number) | undefined;

/** Keys currently being refreshed in the background, to avoid stampedes. */
const inFlight = new Set<string>();

/** Last-resort lookup: an entry past its TTL but inside the grace window. */
async function staleFallback<T>(key: string, now: number): Promise<Cached<T> | null> {
  const hit = mem.get(key);
  if (hit && hit.storedAt + STALE_GRACE_MS > now) {
    return { data: hit.value as T, fromCache: true, retrievedAt: hit.storedAt, stale: true };
  }

  if (dbCacheOn()) {
    const rows = await dbQuery<{ payload: unknown; stored_at: Date }>(
      `select payload, stored_at from api_cache
        where cache_key = $1 and stored_at > now() - ($2 || ' milliseconds')::interval`,
      [key, String(STALE_GRACE_MS)],
    ).catch(() => null);
    if (rows?.[0]) {
      const storedAt = new Date(rows[0].stored_at).getTime();
      return { data: rows[0].payload as T, fromCache: true, retrievedAt: storedAt, stale: true };
    }
  }
  return null;
}

/**
 * Read-through cache: memory -> postgres (if configured) -> upstream.
 * `force` bypasses reads (used by the Refresh button) but still writes.
 *
 * If the loader fails and a recent-enough stale copy exists, the stale copy is
 * served with `stale: true` rather than propagating the error. A transient
 * upstream timeout should degrade the freshness of a widget, not blank it.
 */
export async function cached<T>(key: string, ttlSeconds: Ttl<T>, loader: () => Promise<T>, force = false): Promise<Cached<T>> {
  const ttl = (typeof ttlSeconds === 'number' ? ttlSeconds : DEFAULT_TTL) * 1000;
  const now = Date.now();

  if (!force) {
    const hit = mem.get(key);
    if (hit && hit.expires > now) return { data: hit.value as T, fromCache: true, retrievedAt: hit.storedAt, stale: false };

    // Stale-while-revalidate: an expired-but-recent copy is returned straight
    // away and refreshed in the background. USAspending aggregations take
    // 20-30s when the API is degraded; making every visitor wait that out is
    // the difference between a usable dashboard and a wall of skeletons.
    if (hit && hit.storedAt + STALE_GRACE_MS > now) {
      if (!inFlight.has(key)) {
        inFlight.add(key);
        void (async () => {
          try {
            const fresh = await loader();
            mem.set(key, { value: fresh, expires: Date.now() + ttl, storedAt: Date.now() });
            await writeThrough(key, fresh, ttlFor(ttlSeconds, fresh));
          } catch {
            // Keep serving the stale copy; the next request retries.
          } finally {
            inFlight.delete(key);
          }
        })();
      }
      return { data: hit.value as T, fromCache: true, retrievedAt: hit.storedAt, stale: true };
    }

    if (dbCacheOn()) {
      const rows = await dbQuery<{ payload: unknown; stored_at: Date }>(
        'select payload, stored_at from api_cache where cache_key = $1 and expires_at > now()',
        [key],
      );
      if (rows?.[0]) {
        const storedAt = new Date(rows[0].stored_at).getTime();
        mem.set(key, { value: rows[0].payload, expires: now + ttl, storedAt });
        return { data: rows[0].payload as T, fromCache: true, retrievedAt: storedAt, stale: false };
      }
    }
  }

  let data: T;
  try {
    data = await loader();
  } catch (err) {
    const fallback = await staleFallback<T>(key, now);
    if (fallback) return fallback;
    throw err;
  }

  const seconds = ttlFor(ttlSeconds, data);
  mem.set(key, { value: data, expires: now + seconds * 1000, storedAt: now });
  prune();
  await writeThrough(key, data, seconds);
  return { data, fromCache: false, retrievedAt: now, stale: false };
}

function ttlFor<T>(ttlSeconds: Ttl<T>, data: T): number {
  if (typeof ttlSeconds === 'function') return ttlSeconds(data);
  return ttlSeconds ?? DEFAULT_TTL;
}

async function writeThrough<T>(key: string, data: T, seconds: number): Promise<void> {
  if (!dbCacheOn()) return;
  void dbQuery(
    `insert into api_cache (cache_key, payload, stored_at, expires_at)
     values ($1, $2, now(), now() + ($3 || ' seconds')::interval)
     on conflict (cache_key) do update set payload = excluded.payload, stored_at = excluded.stored_at, expires_at = excluded.expires_at`,
    [key, JSON.stringify(data), String(seconds)],
  );
}

export function cacheStats() {
  prune();
  const now = Date.now();
  let fresh = 0;
  for (const v of mem.values()) if (v.expires > now) fresh++;
  return { entries: mem.size, fresh, dbBacked: dbCacheOn(), defaultTtlSeconds: DEFAULT_TTL };
}
