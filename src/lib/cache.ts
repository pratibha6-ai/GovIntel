import { dbQuery, dbConfigured } from './db';

interface Entry { value: unknown; expires: number; storedAt: number }

/** Per-instance memory cache. On Vercel each lambda keeps its own copy. */
const mem = new Map<string, Entry>();
const MAX_KEYS = 400;
const DEFAULT_TTL = Number(process.env.CACHE_TTL_SECONDS ?? 1800);

function prune() {
  const now = Date.now();
  for (const [k, v] of mem) if (v.expires < now) mem.delete(k);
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

export interface Cached<T> { data: T; fromCache: boolean; retrievedAt: number }

/**
 * Read-through cache: memory -> postgres (if configured) -> upstream.
 * `force` bypasses reads (used by the Refresh button) but still writes.
 */
export async function cached<T>(key: string, ttlSeconds: number | undefined, loader: () => Promise<T>, force = false): Promise<Cached<T>> {
  const ttl = (ttlSeconds ?? DEFAULT_TTL) * 1000;
  const now = Date.now();

  if (!force) {
    const hit = mem.get(key);
    if (hit && hit.expires > now) return { data: hit.value as T, fromCache: true, retrievedAt: hit.storedAt };

    if (dbCacheOn()) {
      const rows = await dbQuery<{ payload: unknown; stored_at: Date }>(
        'select payload, stored_at from api_cache where cache_key = $1 and expires_at > now()',
        [key],
      );
      if (rows?.[0]) {
        const storedAt = new Date(rows[0].stored_at).getTime();
        mem.set(key, { value: rows[0].payload, expires: now + ttl, storedAt });
        return { data: rows[0].payload as T, fromCache: true, retrievedAt: storedAt };
      }
    }
  }

  const data = await loader();
  mem.set(key, { value: data, expires: now + ttl, storedAt: now });
  prune();

  if (dbCacheOn()) {
    void dbQuery(
      `insert into api_cache (cache_key, payload, stored_at, expires_at)
       values ($1, $2, now(), now() + ($3 || ' seconds')::interval)
       on conflict (cache_key) do update set payload = excluded.payload, stored_at = excluded.stored_at, expires_at = excluded.expires_at`,
      [key, JSON.stringify(data), String(ttlSeconds ?? DEFAULT_TTL)],
    );
  }
  return { data, fromCache: false, retrievedAt: now };
}

export function cacheStats() {
  prune();
  return { entries: mem.size, dbBacked: dbCacheOn(), defaultTtlSeconds: DEFAULT_TTL };
}
