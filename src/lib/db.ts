import type { Pool, QueryResultRow } from 'pg';

/**
 * Postgres is OPTIONAL. With no DATABASE_URL the app runs fully on live APIs
 * plus an in-memory cache. When configured it adds: persistent API cache,
 * server-side saved filters, and the warehouse the Python ETL loads into.
 */
let pool: Pool | null = null;
let initTried = false;
let lastError: string | null = null;

export function dbConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

/**
 * Hosted Postgres (Supabase, Neon) requires TLS; a local or self-hosted server
 * usually has none and rejects the handshake outright with "The server does not
 * support SSL connections". Forcing TLS unconditionally therefore breaks local
 * development silently, so the mode is derived from the connection string.
 */
export function needsSsl(url: string | undefined): boolean {
  if (!url) return false;
  const lowered = url.toLowerCase();
  if (/[?&]sslmode=(disable|allow)/.test(lowered)) return false;
  if (/[?&]ssl=(false|0)/.test(lowered)) return false;
  if (/[?&]sslmode=(require|verify-ca|verify-full|prefer)/.test(lowered)) return true;

  // Unix-socket connections (host=/var/run/...) are local by definition.
  if (/[?&]host=%2f|[?&]host=\//.test(lowered)) return false;

  try {
    const host = new URL(url).hostname.toLowerCase();
    if (!host || host === 'localhost' || host === '127.0.0.1' || host === '::1' || host.endsWith('.local')) {
      return false;
    }
  } catch {
    if (lowered.includes('localhost') || lowered.includes('127.0.0.1')) return false;
  }
  return true;
}

async function getPool(): Promise<Pool | null> {
  if (!dbConfigured()) return null;
  if (pool || initTried) return pool;
  initTried = true;
  try {
    const { Pool: PgPool } = await import('pg');
    pool = new PgPool({
      connectionString: process.env.DATABASE_URL,
      max: 3,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 8_000,
      ssl: needsSsl(process.env.DATABASE_URL) ? { rejectUnauthorized: false } : undefined,
    });
    pool.on('error', (e) => {
      lastError = e.message;
    });
  } catch (e) {
    lastError = (e as Error).message;
    pool = null;
  }
  return pool;
}

/** Never throws: a database problem must not take the dashboard down. */
export async function dbQuery<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = [],
): Promise<T[] | null> {
  const p = await getPool();
  if (!p) return null;
  try {
    const res = await p.query<T>(text, params);
    return res.rows;
  } catch (e) {
    lastError = (e as Error).message;
    return null;
  }
}

export async function dbStatus(): Promise<{ configured: boolean; reachable: boolean; error: string | null; tables: Record<string, number> }> {
  if (!dbConfigured()) return { configured: false, reachable: false, error: null, tables: {} };
  const ping = await dbQuery<{ ok: number }>('select 1 as ok');
  if (!ping) return { configured: true, reachable: false, error: lastError, tables: {} };

  const tables: Record<string, number> = {};
  const names = ['naics_categories', 'naics_codes', 'vendors', 'agencies', 'awards', 'procurement_sources', 'users_saved_filters', 'api_cache'];
  for (const t of names) {
    const rows = await dbQuery<{ c: string }>(`select count(*)::text as c from ${t}`);
    if (rows?.[0]) tables[t] = Number(rows[0].c);
  }
  return { configured: true, reachable: true, error: null, tables };
}
