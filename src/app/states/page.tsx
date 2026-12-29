'use client';
import * as React from 'react';
import { Map as MapIcon, ExternalLink, CheckCircle2, CircleSlash } from 'lucide-react';
import { FilterBar } from '@/components/filter-bar';
import { useApi, useFilters } from '@/components/providers';
import { Panel, PanelHeader, SourceNote, ErrorPanel, Skeleton, Badge, Input, EmptyState, cn } from '@/components/ui';
import { UsMap, type MapPoint } from '@/components/us-map';
import { HorizontalBars, MiniTrend } from '@/components/charts';
import { money, num } from '@/lib/format';
import type { StateSource } from '@/lib/states';

interface StateDetail {
  code: string; state: string; obligations: number; records: number;
  smallBusiness: number | null; smallBusinessLabel: string | null;
  topVendor: string | null; topVendorAmount: number | null;
  vendors: { name: string; amount: number }[]; agencies: { name: string; amount: number }[];
  trend: { period: string; amount: number }[]; basis: string; portalUrl: string;
  keywordZero: boolean; baselineObligations: number | null; baselineRecords: number | null;
  datasetName: string | null; apiEndpoint: string | null;
}
interface StatesData {
  federalByState: { code: string; name: string; amount: number }[];
  stateByCode: StateDetail[];
  keyword: string | null;
  registry: StateSource[];
  coverage: { total: number; live: number; manual: number };
}

export default function StatesPage() {
  const { filters, patch } = useFilters();
  const [q, setQ] = React.useState('');
  const { data, meta, loading, error, reload } = useApi<StatesData>('/api/states');

  const points: MapPoint[] = React.useMemo(() => {
    const m = new Map<string, MapPoint>();
    for (const f of data?.federalByState ?? []) m.set(f.code, { code: f.code, name: f.name, amount: f.amount, note: 'Federal place-of-performance obligations' });
    for (const s of data?.stateByCode ?? []) {
      const prev = m.get(s.code);
      m.set(s.code, { code: s.code, name: s.state, amount: (prev?.amount ?? 0) + s.obligations, contracts: s.records, topVendor: s.topVendor, note: prev ? 'Federal + state portal' : 'State portal only' });
    }
    return [...m.values()];
  }, [data]);

  const registry = React.useMemo(() => {
    const needle = q.trim().toLowerCase();
    const rows = data?.registry ?? [];
    if (!needle) return rows;
    return rows.filter((r) => r.state.toLowerCase().includes(needle) || r.code.toLowerCase().includes(needle) || r.portalName.toLowerCase().includes(needle));
  }, [data, q]);

  return (
    <div className="mx-auto max-w-[1600px]">
      <header className="mb-4 flex items-center gap-2">
        <MapIcon size={18} className="text-accent" />
        <div>
          <h1 className="text-lg font-bold tracking-tight text-fg">State Analytics</h1>
          <p className="mt-0.5 text-xs text-muted">Integrated state portals, plus an honest map of what is not machine-readable.</p>
        </div>
      </header>

      <FilterBar />
      {error ? <ErrorPanel message={error} onRetry={reload} /> : null}

      {data ? (
        <Panel className="mb-4 border-accent/25">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 p-3">
            <div><p className="text-[10px] uppercase tracking-wider text-muted">Jurisdictions tracked</p><p className="tabular text-lg font-bold text-fg">{data.coverage.total}</p></div>
            <div><p className="text-[10px] uppercase tracking-wider text-muted">Structured data integrated</p><p className="tabular text-lg font-bold text-good">{data.coverage.live}</p></div>
            <div><p className="text-[10px] uppercase tracking-wider text-muted">Portal link only</p><p className="tabular text-lg font-bold text-warn">{data.coverage.manual}</p></div>
            {data.keyword ? (
              <div className="ml-auto max-w-sm">
                <p className="text-[10px] uppercase tracking-wider text-muted">State keyword match</p>
                <p className="text-[11px] text-fg">“{data.keyword}” <span className="text-muted">— state datasets carry no NAICS codes</span></p>
              </div>
            ) : null}
          </div>
        </Panel>
      ) : null}

      <Panel className="mb-4">
        <PanelHeader title="Procurement activity map" subtitle="Federal place-of-performance obligations + integrated state portal spend" />
        {loading ? <Skeleton className="m-3 h-[420px]" /> : <UsMap points={points} />}
        <SourceNote notes={meta?.notes} source={meta?.source} retrievedAt={meta?.retrievedAt} fromCache={meta?.fromCache} />
      </Panel>

      {filters.level === 'federal' ? (
        <Panel className="mb-4 border-warn/30 bg-warn/5">
          <p className="p-3 text-[11px] text-muted">
            You are viewing <span className="font-semibold text-fg">Federal</span> data. Switch the selector in the header to{' '}
            <button type="button" onClick={() => patch({ level: 'state' })} className="text-accent hover:underline">State</button> or{' '}
            <button type="button" onClick={() => patch({ level: 'combined' })} className="text-accent hover:underline">Combined</button> to query the integrated state portals.
          </p>
        </Panel>
      ) : null}

      {data?.stateByCode.length ? (
        <div className="mb-4 grid gap-4 xl:grid-cols-2">
          {data.stateByCode.map((s) => (
            <Panel key={s.code}>
              <PanelHeader
                title={`${s.state} — ${s.datasetName ?? 'integrated dataset'}`}
                subtitle={`${money(s.obligations)} across ${num(s.records)} records`}
                right={<Badge tone="good"><CheckCircle2 size={9} /> live</Badge>}
              />
              {s.keywordZero ? (
                <div className="m-3 rounded-lg border border-warn/30 bg-warn/5 p-2.5">
                  <p className="text-[11px] font-semibold text-warn">No records matched the keyword “{data.keyword}”</p>
                  <p className="mt-1 text-[10px] leading-relaxed text-muted">
                    This dataset is reachable and holds <span className="tabular text-fg">{num(s.baselineRecords ?? 0)}</span> records
                    (<span className="tabular text-fg">{money(s.baselineObligations)}</span>) for this period — but none of their descriptions contain that phrase.
                    State datasets have no NAICS codes, so try a broader keyword in Advanced filters, or clear it to see the whole dataset.
                  </p>
                </div>
              ) : null}
              <div className="grid gap-3 p-3 sm:grid-cols-2">
                <div>
                  <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted">Top vendors</p>
                  <HorizontalBars multicolor data={s.vendors.slice(0, 6)} height={170} color="#fbbf24" />
                </div>
                <div>
                  <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted">Spend trend</p>
                  <MiniTrend data={s.trend} color="#fbbf24" />
                  <p className="mt-2 text-[10px] text-muted">Top buyer: <span className="text-fg">{s.agencies[0]?.name ?? '—'}</span></p>
                  {s.smallBusinessLabel ? (
                    <p className="mt-1 text-[10px] text-muted">{s.smallBusinessLabel}: <span className="tabular text-good">{money(s.smallBusiness)}</span></p>
                  ) : null}
                </div>
              </div>
              <SourceNote notes={[s.basis]} source={`${s.state} open data`} />
              <div className="flex gap-3 border-t border-line px-4 py-2">
                <a href={s.portalUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[10px] text-accent hover:underline">Official portal <ExternalLink size={9} /></a>
                {s.apiEndpoint ? <a href={s.apiEndpoint} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[10px] text-accent hover:underline">API endpoint <ExternalLink size={9} /></a> : null}
              </div>
            </Panel>
          ))}
        </div>
      ) : filters.level !== 'federal' && !loading ? (
        <Panel className="mb-4"><EmptyState title="No state data for this selection" hint="The selected states have no integrated dataset, or the keyword matched nothing. Clear the state filter to query all integrated states." /></Panel>
      ) : null}

      <Panel>
        <PanelHeader title="State source directory" subtitle="All 50 states + DC, with integration status declared"
          right={<Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search states…" className="w-44" />} />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-[11px]">
            <thead>
              <tr className="border-b border-line bg-surface2/50 text-[10px] uppercase tracking-wider text-muted">
                <th className="px-3 py-2">State</th><th className="px-3 py-2">Official portal</th><th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Update frequency</th><th className="px-3 py-2">Coverage / limitation</th>
              </tr>
            </thead>
            <tbody>
              {registry.map((s) => (
                <tr key={s.code} className={cn('border-b border-line/60 hover:bg-surface2/40', s.integration === 'live' && 'bg-good/[0.03]')}>
                  <td className="px-3 py-2 font-semibold text-fg">{s.code} <span className="font-normal text-muted">{s.state}</span></td>
                  <td className="px-3 py-2">
                    <a href={s.portalUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-accent hover:underline">{s.portalName} <ExternalLink size={9} /></a>
                  </td>
                  <td className="px-3 py-2">
                    {s.integration === 'live'
                      ? <Badge tone="good"><CheckCircle2 size={9} /> structured API</Badge>
                      : <Badge tone="warn"><CircleSlash size={9} /> manual research</Badge>}
                  </td>
                  <td className="px-3 py-2 text-muted">{s.updateFrequency}</td>
                  <td className="px-3 py-2 text-[10px] leading-relaxed text-muted">{s.coverage}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <SourceNote notes={[
          'States marked “manual research” are not scraped and contribute zero records — their portal link is provided so you can research them directly.',
          'Integrated state datasets measure different things (cooperative-contract sales, authority spend, master-contract sales). Never rank states against each other using these numbers.',
        ]} />
      </Panel>
    </div>
  );
}
