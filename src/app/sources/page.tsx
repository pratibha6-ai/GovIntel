'use client';
import * as React from 'react';
import { Database, ExternalLink, CheckCircle2, CircleSlash, KeyRound, AlertTriangle } from 'lucide-react';
import { useApi } from '@/components/providers';
import { Panel, PanelHeader, SourceNote, ErrorPanel, Skeleton, Badge, cn } from '@/components/ui';
import { num } from '@/lib/format';
import type { StateSource } from '@/lib/states';

interface FederalSource { name: string; url: string; status: string; auth: string; updateFrequency: string; coverage: string; setupHint?: string | null }
interface SourcesData {
  federal: FederalSource[];
  states: StateSource[];
  coverage: { total: number; live: number; manual: number };
  infrastructure: {
    database: { configured: boolean; reachable: boolean; error: string | null; tables: Record<string, number> };
    cache: { entries: number; dbBacked: boolean; defaultTtlSeconds: number };
  };
}

export default function SourcesPage() {
  const { data, meta, loading, error, reload } = useApi<SourcesData>('/api/sources');

  return (
    <div className="mx-auto max-w-[1400px]">
      <header className="mb-4 flex items-center gap-2">
        <Database size={18} className="text-accent" />
        <div>
          <h1 className="text-lg font-bold tracking-tight text-fg">Data Sources</h1>
          <p className="mt-0.5 text-xs text-muted">Exactly where every number comes from, and what it does not cover.</p>
        </div>
      </header>

      {error ? <ErrorPanel message={error} onRetry={reload} /> : null}
      {loading ? <Skeleton className="h-64 w-full" /> : null}

      {data ? (
        <>
          <Panel className="mb-4">
            <PanelHeader title="Federal sources" subtitle="Official APIs, no paid tiers" />
            <div className="divide-y divide-line">
              {data.federal.map((f) => (
                <div key={f.name} className="p-3.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <a href={f.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline">
                      {f.name} <ExternalLink size={10} />
                    </a>
                    {f.status === 'live' ? <Badge tone="good"><CheckCircle2 size={9} /> live</Badge> : <Badge tone="warn"><KeyRound size={9} /> not configured</Badge>}
                    <Badge>{f.auth}</Badge>
                    <span className="text-[10px] text-muted">Updates: {f.updateFrequency}</span>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-muted">{f.coverage}</p>
                  {f.setupHint ? (
                    <p className="mt-2 rounded-md border border-warn/30 bg-warn/5 p-2 text-[10px] leading-relaxed text-warn">{f.setupHint}</p>
                  ) : null}
                </div>
              ))}
            </div>
          </Panel>

          <div className="mb-4 grid gap-4 lg:grid-cols-2">
            <Panel>
              <PanelHeader title="Infrastructure" subtitle="Database and cache status" />
              <div className="space-y-2.5 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-muted">PostgreSQL</span>
                  {!data.infrastructure.database.configured
                    ? <Badge>not configured — running API-direct</Badge>
                    : data.infrastructure.database.reachable ? <Badge tone="good">connected</Badge> : <Badge tone="bad">unreachable</Badge>}
                </div>
                {data.infrastructure.database.error ? <p className="text-[10px] text-bad">{data.infrastructure.database.error}</p> : null}
                {Object.keys(data.infrastructure.database.tables).length ? (
                  <div className="rounded-md border border-line bg-surface2 p-2">
                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted">Warehouse rows</p>
                    {Object.entries(data.infrastructure.database.tables).map(([t, c]) => (
                      <p key={t} className="flex justify-between text-[10px]"><span className="text-muted">{t}</span><span className="tabular text-fg">{num(c)}</span></p>
                    ))}
                  </div>
                ) : null}
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-muted">Cache entries (this instance)</span>
                  <span className="tabular text-[11px] text-fg">{num(data.infrastructure.cache.entries)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-muted">Cache TTL</span>
                  <span className="tabular text-[11px] text-fg">{num(data.infrastructure.cache.defaultTtlSeconds)}s</span>
                </div>
                <p className="text-[10px] leading-relaxed text-muted">
                  Without a database the app queries the official APIs directly and caches responses in memory. Adding <code className="text-accent">DATABASE_URL</code> enables a persistent cache, server-side saved filters and the Python ETL warehouse.
                </p>
              </div>
            </Panel>

            <Panel>
              <PanelHeader title="Coverage summary" subtitle="What this platform can and cannot see" />
              <div className="space-y-2 p-3.5">
                <div className="flex items-center justify-between rounded-md border border-good/25 bg-good/5 px-2.5 py-2">
                  <span className="text-[11px] text-fg">States with structured data integrated</span>
                  <span className="tabular text-sm font-bold text-good">{data.coverage.live}</span>
                </div>
                <div className="flex items-center justify-between rounded-md border border-warn/25 bg-warn/5 px-2.5 py-2">
                  <span className="text-[11px] text-fg">States available as manual research only</span>
                  <span className="tabular text-sm font-bold text-warn">{data.coverage.manual}</span>
                </div>
                <div className="mt-2 flex gap-2 rounded-md border border-line p-2.5">
                  <AlertTriangle size={13} className="mt-0.5 shrink-0 text-warn" />
                  <p className="text-[10px] leading-relaxed text-muted">
                    State procurement systems are fragmented. Most publish solicitations as HTML behind a portal with no bulk API. GovIntel does not scrape restricted portals or bypass authentication — where no open dataset exists, the state is labelled unavailable and links to its official site.
                  </p>
                </div>
              </div>
            </Panel>
          </div>

          <Panel>
            <PanelHeader title="State source registry" subtitle="50 states + District of Columbia" />
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1000px] text-left text-[11px]">
                <thead>
                  <tr className="border-b border-line bg-surface2/50 text-[10px] uppercase tracking-wider text-muted">
                    <th className="px-3 py-2">State</th><th className="px-3 py-2">Portal</th><th className="px-3 py-2">Dataset</th>
                    <th className="px-3 py-2">Status</th><th className="px-3 py-2">Frequency</th><th className="px-3 py-2">Coverage</th>
                  </tr>
                </thead>
                <tbody>
                  {data.states.map((s) => (
                    <tr key={s.code} className={cn('border-b border-line/60', s.integration === 'live' && 'bg-good/[0.03]')}>
                      <td className="px-3 py-2 font-semibold text-fg">{s.code}</td>
                      <td className="px-3 py-2"><a href={s.portalUrl} target="_blank" rel="noreferrer" className="text-accent hover:underline">{s.portalName}</a></td>
                      <td className="px-3 py-2 text-muted">
                        {s.apiEndpoint ? <a href={s.apiEndpoint} target="_blank" rel="noreferrer" className="text-accent hover:underline">{s.datasetName}</a> : '—'}
                      </td>
                      <td className="px-3 py-2">
                        {s.integration === 'live' ? <Badge tone="good"><CheckCircle2 size={9} /> live</Badge> : <Badge tone="warn"><CircleSlash size={9} /> manual</Badge>}
                      </td>
                      <td className="px-3 py-2 text-muted">{s.updateFrequency}</td>
                      <td className="px-3 py-2 text-[10px] leading-relaxed text-muted">{s.coverage}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <SourceNote notes={meta?.notes} source={meta?.source} retrievedAt={meta?.retrievedAt} />
          </Panel>
        </>
      ) : null}
    </div>
  );
}
