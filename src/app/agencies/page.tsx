'use client';
import * as React from 'react';
import { Landmark } from 'lucide-react';
import { FilterBar } from '@/components/filter-bar';
import { useApi } from '@/components/providers';
import { Panel, PanelHeader, SourceNote, ErrorPanel, Select, Label, Skeleton, Badge, EmptyState } from '@/components/ui';
import { HorizontalBars, MiniTrend, VerticalBars } from '@/components/charts';
import { money, num, pct } from '@/lib/format';

interface AgencyRank { rank: number; name: string; amount: number; share: number | null }
interface AgencyDetail {
  agency: string; obligations: number; awards: number; avgAward: number | null;
  vendors: { name: string; amount: number }[]; naics: { name: string; code?: string | null; amount: number }[];
  states: { name: string; code?: string | null; amount: number }[]; subAgencies: { name: string; amount: number }[];
  trend: { period: string; amount: number }[]; setAsideObligations: number; setAsideShare: number | null;
}

export default function AgenciesPage() {
  const [selected, setSelected] = React.useState<string>('');
  const ranking = useApi<{ agencies: AgencyRank[]; total: number; partial: boolean }>('/api/agencies');
  const detail = useApi<AgencyDetail>('/api/agencies', { agency: selected || undefined }, { skip: !selected });

  return (
    <div className="mx-auto max-w-[1600px]">
      <header className="mb-4 flex items-center gap-2">
        <Landmark size={18} className="text-accent" />
        <div>
          <h1 className="text-lg font-bold tracking-tight text-fg">Agency Intelligence</h1>
          <p className="mt-0.5 text-xs text-muted">Find the agencies that actually buy what you sell.</p>
        </div>
      </header>

      <FilterBar />
      {ranking.error ? <ErrorPanel message={ranking.error} onRetry={ranking.reload} /> : null}

      <Panel className="mb-4">
        <PanelHeader title="Agencies buying in this category" subtitle="Ranked by obligations within your current filters" />
        <div className="p-3">
          {ranking.loading ? <Skeleton className="h-[320px] w-full" /> : (
            <HorizontalBars multicolor data={(ranking.data?.agencies ?? []).slice(0, 12).map((a) => ({ name: a.name, amount: a.amount }))} height={340} />
          )}
        </div>
        <SourceNote notes={ranking.meta?.notes} source={ranking.meta?.source} retrievedAt={ranking.meta?.retrievedAt} fromCache={ranking.meta?.fromCache} />
      </Panel>

      <Panel className="mb-4">
        <div className="grid gap-3 p-3 sm:grid-cols-2">
          <div>
            <Label>Select an agency to analyse</Label>
            <Select value={selected} onChange={(e) => setSelected(e.target.value)}>
              <option value="">— Choose an agency —</option>
              {(ranking.data?.agencies ?? []).map((a) => <option key={a.name} value={a.name}>{a.name}</option>)}
            </Select>
          </div>
          {selected && detail.data ? (
            <div className="flex items-end gap-4">
              <div><p className="text-[10px] uppercase tracking-wider text-muted">Obligations</p><p className="tabular text-lg font-bold text-accent">{money(detail.data.obligations)}</p></div>
              <div><p className="text-[10px] uppercase tracking-wider text-muted">Awards</p><p className="tabular text-lg font-bold text-fg">{num(detail.data.awards)}</p></div>
              <div><p className="text-[10px] uppercase tracking-wider text-muted">Set-aside</p><p className="tabular text-lg font-bold text-good">{pct(detail.data.setAsideShare)}</p></div>
            </div>
          ) : null}
        </div>
      </Panel>

      {!selected ? (
        <Panel><EmptyState title="Select an agency above" hint="Pick an agency to see its vendors, sub-agencies, NAICS mix, geography, spending history and small-business participation — all restricted to your current filters." /></Panel>
      ) : detail.loading ? (
        <Skeleton className="h-64 w-full" />
      ) : detail.error ? (
        <ErrorPanel message={detail.error} onRetry={detail.reload} />
      ) : detail.data ? (
        <>
          <div className="mb-4 grid gap-4 xl:grid-cols-2">
            <Panel>
              <PanelHeader title="Top vendors at this agency" subtitle="Your competition inside this buyer" />
              <div className="p-3"><HorizontalBars multicolor data={detail.data.vendors.slice(0, 10)} /></div>
            </Panel>
            <Panel>
              <PanelHeader title="Spending history" subtitle="Obligations by fiscal year for this filter slice" />
              <div className="p-3"><MiniTrend data={detail.data.trend} /></div>
              <div className="border-t border-line p-3">
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted">Sub-agencies / buying offices</p>
                <ul className="space-y-1">
                  {detail.data.subAgencies.slice(0, 6).map((s) => (
                    <li key={s.name} className="flex justify-between gap-2 text-[11px]"><span className="truncate text-fg">{s.name}</span><span className="tabular shrink-0 text-muted">{money(s.amount)}</span></li>
                  ))}
                  {!detail.data.subAgencies.length ? <li className="text-[11px] text-muted">No sub-agency breakdown published for this slice.</li> : null}
                </ul>
              </div>
            </Panel>
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <Panel>
              <PanelHeader title="What this agency buys" subtitle="NAICS distribution inside your filters" />
              <div className="p-3"><VerticalBars multicolor data={detail.data.naics.slice(0, 8).map((n) => ({ name: n.code ?? n.name, amount: n.amount }))} /></div>
              <div className="border-t border-line px-4 py-2.5">
                {detail.data.naics.slice(0, 5).map((n) => (
                  <p key={n.name} className="truncate text-[10px] text-muted"><span className="tabular font-medium text-fg">{n.code}</span> {n.name}</p>
                ))}
              </div>
            </Panel>
            <Panel>
              <PanelHeader title="Where the work is performed" subtitle="Place-of-performance distribution" />
              <div className="p-3"><HorizontalBars multicolor data={detail.data.states.slice(0, 10).map((s) => ({ name: s.name, amount: s.amount }))} height={280} color="#818cf8" /></div>
              <div className="border-t border-line px-4 py-3">
                <p className="text-[10px] text-muted">Small-business set-aside obligations: <span className="tabular font-semibold text-good">{money(detail.data.setAsideObligations)}</span></p>
              </div>
            </Panel>
          </div>
          <SourceNote notes={detail.meta?.notes} source={detail.meta?.source} retrievedAt={detail.meta?.retrievedAt} />
        </>
      ) : null}
    </div>
  );
}
