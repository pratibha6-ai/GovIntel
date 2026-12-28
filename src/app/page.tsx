'use client';
import * as React from 'react';
import { AlertTriangle } from 'lucide-react';
import { FilterBar } from '@/components/filter-bar';
import { useApi, useFilters } from '@/components/providers';
import { KpiCard } from '@/components/kpi';
import { FileText, DollarSign, Users, Building2, BadgeCheck, Calculator, Crown, Megaphone } from 'lucide-react';
import { Panel, PanelHeader, SourceNote, ErrorPanel, Badge, Skeleton } from '@/components/ui';
import { TrendChart, HorizontalBars, VerticalBars, ShareDonut, SetAsideChart, GroupedCompare } from '@/components/charts';
import { UsMap, type MapPoint } from '@/components/us-map';
import { money, num, pct, moneyFull } from '@/lib/format';
import { toStateCode } from '@/lib/geo';
import type { OverviewData } from '@/lib/aggregate';

export default function OverviewPage() {
  const { filters } = useFilters();
  const { data, meta, loading, error, reload } = useApi<OverviewData>('/api/overview');
  const naics = useApi<{ code: string; obligations: number; awards: number; avgAward: number | null; vendors: number }[]>('/api/naics', { compare: 1 });

  const k = data?.kpis;
  const showState = filters.level !== 'federal';

  const mapPoints: MapPoint[] = React.useMemo(() => {
    const pts = new Map<string, MapPoint>();
    for (const s of data?.states ?? []) {
      const code = toStateCode(s.code ?? s.name);
      if (code) pts.set(code, { code, name: s.name, amount: s.amount, note: 'Federal place-of-performance obligations' });
    }
    for (const s of data?.stateCoverage ?? []) {
      const prev = pts.get(s.code);
      pts.set(s.code, {
        code: s.code, name: s.state,
        amount: (prev?.amount ?? 0) + s.obligations,
        contracts: s.records,
        note: prev ? 'Federal + integrated state portal' : 'State portal data only',
      });
    }
    return [...pts.values()];
  }, [data]);

  return (
    <div className="mx-auto max-w-[1600px]">
      <header className="mb-4">
        <h1 className="text-lg font-bold tracking-tight text-fg">Procurement Overview</h1>
        <p className="mt-0.5 text-xs text-muted">
          Live competition intelligence for your category, built from official award data.
        </p>
      </header>

      <FilterBar />

      {error ? <ErrorPanel message={error} onRetry={reload} /> : null}

      {data?.errors?.length ? (
        <Panel className="mb-4 border-warn/30 bg-warn/5">
          <div className="flex gap-2 p-3">
            <AlertTriangle size={14} className="mt-0.5 shrink-0 text-warn" />
            <div>
              <p className="text-xs font-semibold text-warn">Some widgets could not load</p>
              <ul className="mt-1 space-y-0.5">
                {data.errors.slice(0, 5).map((e, i) => (
                  <li key={i} className="text-[10px] text-muted"><span className="font-medium text-fg">{e.widget}</span>: {e.message}</li>
                ))}
              </ul>
            </div>
          </div>
        </Panel>
      ) : null}

      {/* KPIs */}
      <section className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        <KpiCard label="Total Awards" value={k?.awardCount ?? null} format={(n) => num(Math.round(n ?? 0))} loading={loading}
          tone="blue" icon={<FileText size={14} />}
          hint="Distinct awards with transaction activity inside the selected period (USAspending spending_by_award_count). Not a sum of transactions." />
        <KpiCard label="Total Obligations" value={k?.obligations ?? null} format={money} loading={loading} tone="cyan" icon={<DollarSign size={14} />}
          hint="Sum of transaction obligations recorded in the period. This is money actually obligated — NOT contract ceiling value." />
        <KpiCard label="Unique Vendors" value={k?.uniqueVendors ?? null} format={(n) => num(Math.round(n ?? 0))} loading={loading}
          tone="violet" icon={<Users size={14} />}
          suffix={k?.uniqueVendorsPartial ? '+' : undefined}
          hint="Distinct prime recipients retrieved for this slice. A '+' means more exist upstream than were fetched, so treat it as a floor." />
        <KpiCard label="Agencies" value={k?.uniqueAgencies ?? null} format={(n) => num(Math.round(n ?? 0))} loading={loading}
          tone="pink" icon={<Building2 size={14} />}
          suffix={k?.uniqueAgenciesPartial ? '+' : undefined} hint="Distinct top-tier awarding agencies buying in this slice." />
        <KpiCard label="Set-Aside Value" value={k?.setAsideObligations ?? null} format={money} loading={loading} tone="green" icon={<BadgeCheck size={14} />}
          sub={k?.setAsideShare != null ? `${pct(k.setAsideShare)} of obligations` : undefined}
          hint="Obligations on awards carrying a FAR small-business set-aside code. Vendors can be small without a set-aside, so this understates total small-business work." />
        <KpiCard label="Avg per Award" value={k?.avgAward ?? null} format={money} loading={loading} tone="slate" icon={<Calculator size={14} />}
          hint="Period obligations divided by award count. A rough sizing signal, not an official contract value." />
        <KpiCard label="Top Vendor Share" value={k?.topVendorShare != null ? k.topVendorShare * 100 : null} format={(n) => `${(n ?? 0).toFixed(1)}`} suffix="%" loading={loading}
          tone={k?.topVendorShare && k.topVendorShare > 0.3 ? 'red' : 'amber'} icon={<Crown size={14} />} sub={k?.topVendorName ?? undefined}
          hint="Largest single recipient's share of obligations within this filtered slice only." />
        <KpiCard label="Open Opportunities" value={k?.openOpportunities ?? null} format={(n) => num(Math.round(n ?? 0))} loading={loading}
          tone="amber" icon={<Megaphone size={14} />}
          sub={k?.opportunitiesConfigured ? 'SAM.gov, last 60 days' : 'SAM.gov key not configured'}
          hint="Active solicitations from SAM.gov. Requires a free api.data.gov key; kept separate from award analytics." />
      </section>

      {/* Trend */}
      <Panel className="mb-4">
        <PanelHeader title="Government Spending Trend" subtitle="Obligations by fiscal year for the selected category"
          info="Federal and state series are drawn separately and never summed: their coverage is not equivalent."
          right={<Badge tone="accent">{filters.naics.length} NAICS</Badge>} />
        <div className="p-3">
          {loading ? <Skeleton className="h-[260px] w-full" /> : <TrendChart data={data?.trend ?? []} showState={showState} />}
        </div>
        <SourceNote notes={meta?.notes} source={meta?.source} retrievedAt={meta?.retrievedAt} fromCache={meta?.fromCache} />
      </Panel>

      {/* Vendors + market share */}
      <div className="mb-4 grid gap-4 xl:grid-cols-2">
        <Panel>
          <PanelHeader title="Top 10 Government Vendors" subtitle="Prime recipients ranked by obligations in this slice" />
          <div className="p-3">
            {loading ? <Skeleton className="h-[300px] w-full" /> : <HorizontalBars multicolor data={data?.topVendors ?? []} />}
          </div>
          <SourceNote notes={['Prime recipients only — subcontractors are not represented in these totals.']} />
        </Panel>

        <Panel>
          <PanelHeader title="Vendor Market Share" subtitle="Concentration within the selected slice"
            info="Share = vendor obligations ÷ total obligations for your current filters, not the whole federal market." />
          <div className="p-3">
            {loading ? <Skeleton className="h-[300px] w-full" /> : <ShareDonut data={data?.topVendors ?? []} total={data?.kpis.obligations ?? 0} />}
          </div>
          {data?.concentration ? (
            <div className="grid grid-cols-4 gap-2 border-t border-line px-4 py-3">
              {[
                { l: 'Top 1', v: pct(data.concentration.top1Share) },
                { l: 'Top 5', v: pct(data.concentration.top5Share) },
                { l: 'Top 10', v: pct(data.concentration.top10Share) },
                { l: 'HHI', v: data.concentration.hhi != null ? num(data.concentration.hhi) : '—' },
              ].map((s) => (
                <div key={s.l}>
                  <p className="text-[9px] uppercase tracking-wider text-muted">{s.l}</p>
                  <p className="tabular text-sm font-bold text-fg">{s.v}</p>
                </div>
              ))}
            </div>
          ) : null}
          <SourceNote notes={data?.concentration ? [data.concentration.basis, data.concentration.hhiLabel ? `HHI reading: ${data.concentration.hhiLabel} (DOJ/FTC thresholds: <1500 unconcentrated, 1500–2500 moderate, >2500 high).` : ''].filter(Boolean) : undefined} />
        </Panel>
      </div>

      {/* Agencies + small business */}
      <div className="mb-4 grid gap-4 xl:grid-cols-2">
        <Panel>
          <PanelHeader title="Agency-wise Contract Distribution" subtitle="Which agencies award the most in this category" />
          <div className="p-3">
            {loading ? <Skeleton className="h-[260px] w-full" /> : <VerticalBars multicolor data={(data?.agencies ?? []).slice(0, 10).map((a) => ({ name: a.name, amount: a.amount }))} />}
          </div>
          <SourceNote notes={['Awarding agencies at top tier. An agency may fund work executed by another agency.']} />
        </Panel>

        <Panel>
          <PanelHeader title="Small Business Participation" subtitle="Set-aside vs other obligations"
            info="Based on FAR set-aside codes present on the award. Absence of a set-aside does not mean the vendor is large." />
          <div className="p-3">
            {loading ? <Skeleton className="h-[240px] w-full" /> : <SetAsideChart setAside={data?.setAside.setAsideObligations ?? 0} other={data?.setAside.otherObligations ?? 0} />}
          </div>
          <div className="border-t border-line px-4 py-3">
            <p className="text-[10px] text-muted">
              Set-aside obligations: <span className="tabular font-semibold text-good">{moneyFull(data?.setAside.setAsideObligations ?? null)}</span>
              {k?.setAsideShare != null ? <> · {pct(k.setAsideShare)} of the slice</> : null}
            </p>
          </div>
        </Panel>
      </div>

      {/* Map */}
      <Panel className="mb-4">
        <PanelHeader title="State Procurement Activity" subtitle="Federal place-of-performance obligations, plus integrated state portals"
          info="Federal values are place of performance, not vendor headquarters. State-portal values only exist for integrated states." />
        {loading ? <Skeleton className="m-3 h-[420px]" /> : <UsMap points={mapPoints} />}
        <SourceNote notes={['Only states with an accessible structured dataset contribute state-portal values; all others show federal data only.']} />
      </Panel>

      {/* NAICS comparison */}
      <Panel>
        <PanelHeader title="Procurement Category Comparison" subtitle="Your selected NAICS codes side by side" />
        <div className="p-3">
          {naics.loading ? <Skeleton className="h-[280px] w-full" /> : <GroupedCompare data={naics.data ?? []} />}
        </div>
        {naics.data?.length ? (
          <div className="overflow-x-auto border-t border-line">
            <table className="w-full min-w-[640px] text-left text-[11px]">
              <thead>
                <tr className="border-b border-line bg-surface2/50 text-[10px] uppercase tracking-wider text-muted">
                  <th className="px-3 py-2">NAICS</th><th className="px-3 py-2">Obligations</th><th className="px-3 py-2">Awards</th>
                  <th className="px-3 py-2">Avg award</th><th className="px-3 py-2">Vendors</th>
                </tr>
              </thead>
              <tbody>
                {naics.data.map((r) => (
                  <tr key={r.code} className="border-b border-line/60">
                    <td className="px-3 py-2 font-medium text-fg">{r.code}</td>
                    <td className="tabular px-3 py-2 text-accent">{money(r.obligations)}</td>
                    <td className="tabular px-3 py-2">{num(r.awards)}</td>
                    <td className="tabular px-3 py-2">{money(r.avgAward)}</td>
                    <td className="tabular px-3 py-2">{num(r.vendors)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        <SourceNote notes={naics.meta?.notes} source={naics.meta?.source} retrievedAt={naics.meta?.retrievedAt} />
      </Panel>
    </div>
  );
}
