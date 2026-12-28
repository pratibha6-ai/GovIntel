'use client';
import * as React from 'react';
import { Swords, X, TrendingUp } from 'lucide-react';
import { FilterBar } from '@/components/filter-bar';
import { useApi, useFilters } from '@/components/providers';
import { Panel, PanelHeader, SourceNote, ErrorPanel, Button, Badge, Skeleton, EmptyState, cn } from '@/components/ui';
import { MiniTrend, ShareTreemap, HorizontalBars } from '@/components/charts';
import { money, num, pct } from '@/lib/format';
import type { Concentration } from '@/lib/analytics';

interface RankedVendor { rank: number; name: string; amount: number; federal: number; state: number; contracts: number | null; share: number | null }
interface VendorData { vendors: RankedVendor[]; total: number; concentration: Concentration }
interface Profile {
  name: string; obligations: number; awards: number; avgAward: number | null;
  agencies: { name: string; amount: number }[]; states: { name: string; code?: string | null; amount: number }[];
  naics: { name: string; code?: string | null; amount: number }[]; trend: { period: string; amount: number }[];
}

export default function VendorsPage() {
  const { filters } = useFilters();
  const [expanded, setExpanded] = React.useState<string | null>(null);
  const [compare, setCompare] = React.useState<string[]>([]);

  const { data, meta, loading, error, reload } = useApi<VendorData>('/api/vendors');
  const profile = useApi<Profile>('/api/vendors', { profile: expanded ?? undefined }, { skip: !expanded });
  const comparison = useApi<Profile[]>('/api/vendors', { compare: compare.join('|') }, { skip: compare.length < 2 });

  const toggleCompare = (name: string) =>
    setCompare((prev) => (prev.includes(name) ? prev.filter((n) => n !== name) : prev.length >= 5 ? prev : [...prev, name]));

  const conc = data?.concentration;

  return (
    <div className="mx-auto max-w-[1600px]">
      <header className="mb-4 flex items-center gap-2">
        <Swords size={18} className="text-accent" />
        <div>
          <h1 className="text-lg font-bold tracking-tight text-fg">Vendor Competition Explorer</h1>
          <p className="mt-0.5 text-xs text-muted">Who is winning the work in your category, and how concentrated the field is.</p>
        </div>
      </header>

      <FilterBar />
      {error ? <ErrorPanel message={error} onRetry={reload} /> : null}

      {/* Concentration */}
      <div className="mb-4 grid gap-4 lg:grid-cols-3">
        <Panel className="lg:col-span-1">
          <PanelHeader title="Market Concentration" info="Computed over the recipients retrieved for your filter slice. With a truncated vendor list the HHI is a lower bound." />
          <div className="grid grid-cols-2 gap-3 p-4">
            {[
              { l: 'Top 5 share', v: pct(conc?.top5Share), tone: 'text-accent' },
              { l: 'Top 10 share', v: pct(conc?.top10Share), tone: 'text-accent' },
              { l: 'HHI', v: conc?.hhi != null ? num(conc.hhi) : '—', tone: 'text-fg' },
              { l: 'Vendors analysed', v: conc ? num(conc.vendorsAnalyzed) : '—', tone: 'text-fg' },
            ].map((s) => (
              <div key={s.l}>
                <p className="text-[10px] uppercase tracking-wider text-muted">{s.l}</p>
                <p className={cn('tabular text-lg font-bold', s.tone)}>{loading ? '…' : s.v}</p>
              </div>
            ))}
          </div>
          {conc?.hhiLabel ? (
            <div className="px-4 pb-3">
              <Badge tone={conc.hhiLabel === 'Highly concentrated' ? 'bad' : conc.hhiLabel === 'Moderately concentrated' ? 'warn' : 'good'}>{conc.hhiLabel}</Badge>
            </div>
          ) : null}
          <SourceNote notes={conc ? [conc.basis] : undefined} />
        </Panel>

        <Panel className="lg:col-span-2">
          <PanelHeader title="Competitive Landscape" subtitle="Relative size of the top recipients in this slice" />
          <div className="p-3">{loading ? <Skeleton className="h-[300px] w-full" /> : <ShareTreemap data={data?.vendors.slice(0, 20).map((v) => ({ name: v.name, amount: v.amount })) ?? []} />}</div>
        </Panel>
      </div>

      {/* Comparison */}
      {compare.length >= 2 && comparison.data ? (
        <Panel className="mb-4">
          <PanelHeader title={`Vendor Comparison (${comparison.data.length})`} subtitle="Identical filters applied to every vendor"
            right={<Button size="sm" variant="ghost" onClick={() => setCompare([])}>Clear</Button>} />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-[11px]">
              <thead>
                <tr className="border-b border-line bg-surface2/50 text-[10px] uppercase tracking-wider text-muted">
                  <th className="px-3 py-2">Metric</th>
                  {comparison.data.map((v) => <th key={v.name} className="px-3 py-2">{v.name}</th>)}
                </tr>
              </thead>
              <tbody>
                {([
                  ['Obligations', (v: Profile) => money(v.obligations)],
                  ['Awards', (v: Profile) => num(v.awards)],
                  ['Avg per award', (v: Profile) => money(v.avgAward)],
                  ['Agencies served', (v: Profile) => num(v.agencies.length)],
                  ['States present', (v: Profile) => num(v.states.length)],
                  ['NAICS covered', (v: Profile) => num(v.naics.length)],
                  ['Top agency', (v: Profile) => v.agencies[0]?.name ?? '—'],
                ] as [string, (v: Profile) => string][]).map(([label, fn]) => (
                  <tr key={label} className="border-b border-line/60">
                    <td className="px-3 py-2 font-medium text-muted">{label}</td>
                    {comparison.data!.map((v) => <td key={v.name} className="tabular px-3 py-2 text-fg">{fn(v)}</td>)}
                  </tr>
                ))}
                <tr>
                  <td className="px-3 py-2 font-medium text-muted">Trend</td>
                  {comparison.data.map((v) => <td key={v.name} className="px-3 py-2"><MiniTrend data={v.trend} /></td>)}
                </tr>
              </tbody>
            </table>
          </div>
          <SourceNote notes={comparison.meta?.notes} source={comparison.meta?.source} retrievedAt={comparison.meta?.retrievedAt} />
        </Panel>
      ) : compare.length === 1 ? (
        <Panel className="mb-4 border-accent/30">
          <p className="p-3 text-[11px] text-muted">Select at least one more vendor to compare. <span className="text-accent">{compare[0]}</span> is queued.</p>
        </Panel>
      ) : null}

      {/* Rankings */}
      <Panel>
        <PanelHeader title="Vendor Rankings" subtitle={`${data?.vendors.length ?? 0} recipients · ${money(data?.total ?? null)} total obligations in slice`}
          right={compare.length ? <Badge tone="accent">{compare.length} selected to compare</Badge> : undefined} />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left">
            <thead>
              <tr className="border-b border-line bg-surface2/50 text-[10px] uppercase tracking-wider text-muted">
                <th className="px-3 py-2 w-12">#</th><th className="px-3 py-2">Vendor</th>
                <th className="px-3 py-2 text-right">Obligations</th>
                {filters.level !== 'federal' ? <th className="px-3 py-2 text-right">Federal / State</th> : null}
                <th className="px-3 py-2 text-right">Contracts</th><th className="px-3 py-2 text-right">Share</th><th className="px-3 py-2 w-40">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 10 }).map((_, i) => (
                  <tr key={i} className="border-b border-line/60"><td colSpan={7} className="px-3 py-3"><div className="h-3 animate-pulse rounded bg-surface2" /></td></tr>
                ))
              ) : !data?.vendors.length ? (
                <tr><td colSpan={7}><EmptyState title="No vendors found" hint="No prime recipients matched these filters. Try widening the fiscal-year range or removing NAICS codes." /></td></tr>
              ) : (
                data.vendors.slice(0, 50).map((v) => (
                  <React.Fragment key={v.name}>
                    <tr className={cn('border-b border-line/60 transition-colors hover:bg-surface2/40', expanded === v.name && 'bg-surface2/60')}>
                      <td className="tabular px-3 py-2.5 text-[11px] text-muted">{v.rank}</td>
                      <td className="px-3 py-2.5 text-[11px] font-medium text-fg">{v.name}</td>
                      <td className="tabular px-3 py-2.5 text-right text-[11px] text-accent">{money(v.amount)}</td>
                      {filters.level !== 'federal' ? (
                        <td className="tabular px-3 py-2.5 text-right text-[10px] text-muted">{money(v.federal)} / {money(v.state)}</td>
                      ) : null}
                      <td className="tabular px-3 py-2.5 text-right text-[11px]">{v.contracts != null ? num(v.contracts) : '—'}</td>
                      <td className="tabular px-3 py-2.5 text-right text-[11px]">{pct(v.share)}</td>
                      <td className="px-3 py-2.5">
                        <div className="flex gap-1">
                          <Button size="sm" variant="ghost" onClick={() => setExpanded(expanded === v.name ? null : v.name)}>
                            {expanded === v.name ? 'Hide' : 'Profile'}
                          </Button>
                          <Button size="sm" variant={compare.includes(v.name) ? 'primary' : 'ghost'} onClick={() => toggleCompare(v.name)}>
                            {compare.includes(v.name) ? <X size={11} /> : '+'} Compare
                          </Button>
                        </div>
                      </td>
                    </tr>
                    {expanded === v.name ? (
                      <tr className="border-b border-line bg-surface2/30">
                        <td colSpan={7} className="p-4">
                          {profile.loading ? <Skeleton className="h-40 w-full" /> : profile.data ? (
                            <div className="grid gap-4 lg:grid-cols-4">
                              <div>
                                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted">Award value trend</p>
                                <MiniTrend data={profile.data.trend} />
                                <div className="mt-2 space-y-1 text-[11px]">
                                  <p className="text-muted">Awards: <span className="tabular font-semibold text-fg">{num(profile.data.awards)}</span></p>
                                  <p className="text-muted">Avg per award: <span className="tabular font-semibold text-fg">{money(profile.data.avgAward)}</span></p>
                                </div>
                              </div>
                              <div>
                                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted">Agencies served ({profile.data.agencies.length})</p>
                                <ul className="space-y-1">
                                  {profile.data.agencies.slice(0, 5).map((a) => (
                                    <li key={a.name} className="flex justify-between gap-2 text-[11px]"><span className="truncate text-fg">{a.name}</span><span className="tabular shrink-0 text-muted">{money(a.amount)}</span></li>
                                  ))}
                                </ul>
                              </div>
                              <div>
                                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted">States ({profile.data.states.length})</p>
                                <div className="flex flex-wrap gap-1">
                                  {profile.data.states.slice(0, 14).map((s) => <Badge key={s.name}>{s.code ?? s.name}</Badge>)}
                                </div>
                              </div>
                              <div>
                                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted">NAICS coverage</p>
                                <ul className="space-y-1">
                                  {profile.data.naics.slice(0, 5).map((nc) => (
                                    <li key={nc.name} className="flex justify-between gap-2 text-[11px]"><span className="truncate text-fg">{nc.code ?? nc.name}</span><span className="tabular shrink-0 text-muted">{money(nc.amount)}</span></li>
                                  ))}
                                </ul>
                              </div>
                            </div>
                          ) : <p className="text-[11px] text-muted">Profile unavailable.</p>}
                        </td>
                      </tr>
                    ) : null}
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
        <SourceNote notes={meta?.notes} source={meta?.source} retrievedAt={meta?.retrievedAt} fromCache={meta?.fromCache} />
      </Panel>

      <Panel className="mt-4">
        <PanelHeader title="Where smaller vendors are winning" subtitle="Recipients ranked 11–30 in this slice" info="A pragmatic way to spot teaming partners and achievable niches below the incumbents." />
        <div className="p-3">
          {loading ? <Skeleton className="h-[300px] w-full" /> : (
            <HorizontalBars multicolor data={(data?.vendors ?? []).slice(10, 30).map((v) => ({ name: v.name, amount: v.amount }))} height={380} color="#34d399" />
          )}
        </div>
      </Panel>
    </div>
  );
}
