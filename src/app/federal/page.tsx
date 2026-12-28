'use client';
import * as React from 'react';
import { Flag, ExternalLink, KeyRound } from 'lucide-react';
import { FilterBar } from '@/components/filter-bar';
import { useApi } from '@/components/providers';
import { KpiCard } from '@/components/kpi';
import { Panel, PanelHeader, SourceNote, ErrorPanel, Skeleton, Badge, EmptyState } from '@/components/ui';
import { TrendChart, HorizontalBars, SetAsideChart } from '@/components/charts';
import { money, num, pct, shortDate } from '@/lib/format';
import type { OverviewData } from '@/lib/aggregate';
import type { OpportunityResult } from '@/lib/sam';

export default function FederalPage() {
  const { data, meta, loading, error, reload } = useApi<OverviewData>('/api/overview', { level: 'federal' });
  const opps = useApi<OpportunityResult>('/api/opportunities', { days: 90 });

  const k = data?.kpis;

  return (
    <div className="mx-auto max-w-[1600px]">
      <header className="mb-4 flex items-center gap-2">
        <Flag size={18} className="text-accent" />
        <div>
          <h1 className="text-lg font-bold tracking-tight text-fg">Federal Analytics</h1>
          <p className="mt-0.5 text-xs text-muted">Prime federal contract awards from USAspending.gov, plus active SAM.gov solicitations.</p>
        </div>
      </header>

      <FilterBar />
      {error ? <ErrorPanel message={error} onRetry={reload} /> : null}

      <section className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Federal obligations" value={k?.obligations ?? null} format={money} loading={loading} tone="cyan" hint="Transaction obligations inside the selected period." />
        <KpiCard label="Awards" value={k?.awardCount ?? null} format={(n) => num(Math.round(n ?? 0))} loading={loading} />
        <KpiCard label="Prime vendors" value={k?.uniqueVendors ?? null} format={(n) => num(Math.round(n ?? 0))} suffix={k?.uniqueVendorsPartial ? '+' : undefined} loading={loading} />
        <KpiCard label="Set-aside share" value={k?.setAsideShare != null ? k.setAsideShare * 100 : null} format={(n) => (n ?? 0).toFixed(1)} suffix="%" tone="green" loading={loading} />
      </section>

      <Panel className="mb-4">
        <PanelHeader title="Federal spending trend" subtitle="Obligations by fiscal year" />
        <div className="p-3">{loading ? <Skeleton className="h-[260px] w-full" /> : <TrendChart data={data?.trend ?? []} showState={false} />}</div>
        <SourceNote notes={meta?.notes} source={meta?.source} retrievedAt={meta?.retrievedAt} fromCache={meta?.fromCache} />
      </Panel>

      <div className="mb-4 grid gap-4 xl:grid-cols-2">
        <Panel>
          <PanelHeader title="Top federal agencies" subtitle="By obligations in this category" />
          <div className="p-3">{loading ? <Skeleton className="h-[300px] w-full" /> : <HorizontalBars multicolor data={(data?.agencies ?? []).slice(0, 10)} />}</div>
        </Panel>
        <Panel>
          <PanelHeader title="Small business participation" subtitle="Set-aside vs other obligations" />
          <div className="p-3">{loading ? <Skeleton className="h-[240px] w-full" /> : <SetAsideChart setAside={data?.setAside.setAsideObligations ?? 0} other={data?.setAside.otherObligations ?? 0} />}</div>
        </Panel>
      </div>

      <Panel>
        <PanelHeader
          title="Active Opportunities (SAM.gov)"
          subtitle="Open solicitations matching your NAICS selection — kept separate from award analytics"
          right={opps.data?.configured ? <Badge tone="good">connected</Badge> : <Badge tone="warn">not configured</Badge>}
          info="A solicitation is future buying intent. It is never mixed into obligation totals."
        />
        {!opps.data?.configured ? (
          <div className="p-4">
            <div className="flex gap-3 rounded-lg border border-warn/30 bg-warn/5 p-3.5">
              <KeyRound size={16} className="mt-0.5 shrink-0 text-warn" />
              <div>
                <p className="text-xs font-semibold text-warn">SAM.gov API key not configured</p>
                <p className="mt-1 text-[11px] leading-relaxed text-muted">
                  No opportunity data is displayed rather than showing placeholder rows. To enable this panel:
                </p>
                <ol className="mt-2 space-y-1 text-[11px] leading-relaxed text-muted">
                  <li>1. Request a free key at <a className="text-accent hover:underline" href="https://api.data.gov/signup/" target="_blank" rel="noreferrer">api.data.gov/signup</a> — it arrives by email in seconds.</li>
                  <li>2. Sign in at <a className="text-accent hover:underline" href="https://sam.gov/" target="_blank" rel="noreferrer">SAM.gov</a>, open your profile → <span className="text-fg">Account Details</span>, and generate/link the public API key.</li>
                  <li>3. Set <code className="rounded bg-surface2 px-1 text-accent">SAM_API_KEY</code> in your environment (Vercel → Settings → Environment Variables) and redeploy.</li>
                </ol>
              </div>
            </div>
          </div>
        ) : opps.loading ? (
          <Skeleton className="m-3 h-40" />
        ) : opps.data.error ? (
          <ErrorPanel message={opps.data.error} onRetry={opps.reload} />
        ) : !opps.data.items.length ? (
          <EmptyState title="No open solicitations" hint="Nothing posted for these NAICS codes in the selected window." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-[11px]">
              <thead>
                <tr className="border-b border-line bg-surface2/50 text-[10px] uppercase tracking-wider text-muted">
                  <th className="px-3 py-2">Title</th><th className="px-3 py-2">Solicitation</th><th className="px-3 py-2">Agency</th>
                  <th className="px-3 py-2">Type</th><th className="px-3 py-2">NAICS</th><th className="px-3 py-2">Set-aside</th>
                  <th className="px-3 py-2">Posted</th><th className="px-3 py-2">Response due</th><th className="px-3 py-2">Link</th>
                </tr>
              </thead>
              <tbody>
                {opps.data.items.slice(0, 40).map((o) => (
                  <tr key={o.noticeId} className="border-b border-line/60 hover:bg-surface2/40">
                    <td className="px-3 py-2 font-medium text-fg">{o.title.length > 60 ? `${o.title.slice(0, 59)}…` : o.title}</td>
                    <td className="tabular px-3 py-2 text-muted">{o.solicitationNumber ?? '—'}</td>
                    <td className="px-3 py-2 text-muted">{o.agency ? (o.agency.length > 34 ? `${o.agency.slice(0, 33)}…` : o.agency) : '—'}</td>
                    <td className="px-3 py-2 text-muted">{o.noticeType ?? '—'}</td>
                    <td className="tabular px-3 py-2">{o.naics ?? '—'}</td>
                    <td className="px-3 py-2">{o.setAside ? <Badge tone="good">{o.setAside}</Badge> : '—'}</td>
                    <td className="px-3 py-2 text-muted">{shortDate(o.postedDate)}</td>
                    <td className="px-3 py-2 text-muted">{shortDate(o.responseDeadline)}</td>
                    <td className="px-3 py-2">
                      {o.link ? <a href={o.link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-accent hover:underline">Open <ExternalLink size={10} /></a> : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <SourceNote notes={opps.meta?.notes} source={opps.meta?.source} retrievedAt={opps.meta?.retrievedAt} />
      </Panel>
    </div>
  );
}
