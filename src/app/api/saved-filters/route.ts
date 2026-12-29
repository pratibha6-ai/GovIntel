import { NextResponse } from 'next/server';
import { dbConfigured, dbQuery } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
// USAspending aggregations are spiky; give the function room to retry.
export const maxDuration = 60;

/**
 * Server-side saved filters require Postgres. Without DATABASE_URL the client
 * falls back to localStorage, so the feature still works for a single browser.
 */
export async function GET(req: Request) {
  if (!dbConfigured()) return NextResponse.json({ storage: 'local', items: [] });
  const userId = new URL(req.url).searchParams.get('userId') ?? 'anonymous';
  const rows = await dbQuery(
    'select id, name, category, selected_naics_codes, selected_states, selected_agencies, created_at from users_saved_filters where user_id = $1 order by created_at desc limit 50',
    [userId],
  );
  if (!rows) return NextResponse.json({ storage: 'local', items: [], error: 'Database unreachable; using browser storage.' });
  return NextResponse.json({ storage: 'database', items: rows });
}

export async function POST(req: Request) {
  if (!dbConfigured()) return NextResponse.json({ storage: 'local', saved: false, reason: 'No DATABASE_URL configured.' }, { status: 200 });
  try {
    const body = (await req.json()) as { userId?: string; name?: string; category?: string; naics?: string[]; states?: string[]; agencies?: string[] };
    const rows = await dbQuery(
      `insert into users_saved_filters (user_id, name, category, selected_naics_codes, selected_states, selected_agencies)
       values ($1,$2,$3,$4,$5,$6) returning id`,
      [body.userId ?? 'anonymous', body.name ?? 'Untitled', body.category ?? null, body.naics ?? [], body.states ?? [], body.agencies ?? []],
    );
    if (!rows) return NextResponse.json({ storage: 'local', saved: false, reason: 'Database unreachable.' });
    return NextResponse.json({ storage: 'database', saved: true, id: rows[0]?.id });
  } catch (e) {
    return NextResponse.json({ saved: false, reason: (e as Error).message }, { status: 400 });
  }
}
