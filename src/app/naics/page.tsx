'use client';
import * as React from 'react';
import { Boxes, Plus, Check } from 'lucide-react';
import { FilterBar } from '@/components/filter-bar';
import { useApi, useFilters } from '@/components/providers';
import { Panel, PanelHeader, SourceNote, Input, Label, Skeleton, Badge, Button, EmptyState, cn } from '@/components/ui';
import { GroupedCompare } from '@/components/charts';
import { money, num } from '@/lib/format';
import { CATEGORIES } from '@/lib/naics-catalog';
import type { NaicsNode } from '@/lib/usaspending';

function Tree({ nodes, selected, onToggle, depth = 0 }: { nodes: NaicsNode[]; selected: string[]; onToggle: (c: string) => void; depth?: number }) {
  return (
    <ul className={cn(depth > 0 && 'ml-3 border-l border-line pl-2')}>
      {nodes.map((n) => {
        const on = selected.includes(n.naics);
        return (
          <li key={`${n.naics}-${depth}`} className="py-0.5">
            <div className="flex items-start gap-2">
              <button type="button"
                onClick={() => onToggle(n.naics)}
                className={cn('mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors', on ? 'border-accent bg-accent text-[rgb(7,12,24)]' : 'border-line hover:border-accent/60')}
                aria-label={`Toggle ${n.naics}`}
              >
                {on ? <Check size={10} strokeWidth={3.5} /> : <Plus size={9} className="text-muted" />}
              </button>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] leading-snug">
                  <span className="tabular font-semibold text-fg">{n.naics}</span>{' '}
                  <span className="text-muted">{n.naics_description}</span>
                  {n.year_retired ? <Badge tone="warn" className="ml-1">retired {n.year_retired}</Badge> : null}
                </p>
              </div>
            </div>
            {n.children?.length ? <Tree nodes={n.children} selected={selected} onToggle={onToggle} depth={depth + 1} /> : null}
          </li>
        );
      })}
    </ul>
  );
}

/** Hue cycle for the category grid — purely presentational. */
const CAT_TINTS = [
  'var(--accent)', 'var(--accent2)', 'var(--violet)', 'var(--good)',
  'var(--warn)', 'var(--pink)', 'var(--bad)', 'var(--muted)',
];

export default function NaicsPage() {
  const { filters, patch } = useFilters();
  const [q, setQ] = React.useState('');
  const [debounced, setDebounced] = React.useState('');

  React.useEffect(() => {
    const t = setTimeout(() => setDebounced(q), 350);
    return () => clearTimeout(t);
  }, [q]);

  const search = useApi<{ results: NaicsNode[] }>('/api/naics', { q: debounced || undefined });
  const compare = useApi<{ code: string; obligations: number; awards: number; avgAward: number | null; vendors: number; vendorsPartial: boolean }[]>('/api/naics', { compare: 1 });

  const toggle = (code: string) => patch({ naics: filters.naics.includes(code) ? filters.naics.filter((c) => c !== code) : [...filters.naics, code] });

  return (
    <div className="mx-auto max-w-[1600px]">
      <header className="mb-4 flex items-center gap-2">
        <Boxes size={18} className="text-accent" />
        <div>
          <h1 className="text-lg font-bold tracking-tight text-fg">NAICS Explorer</h1>
          <p className="mt-0.5 text-xs text-muted">Search the official registry, build your own code set, and compare categories head to head.</p>
        </div>
      </header>

      <FilterBar />

      <div className="mb-4 grid gap-4 lg:grid-cols-5">
        <Panel className="lg:col-span-2">
          <PanelHeader title="Official NAICS registry" subtitle="Live search against the government code list" />
          <div className="p-3">
            <Label>Search by keyword or code</Label>
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. temporary help, 5415, engineering" />
            <div className="mt-3 max-h-[420px] overflow-y-auto pr-1">
              {search.loading ? <Skeleton className="h-40 w-full" />
                : search.data?.results?.length ? <Tree nodes={search.data.results} selected={filters.naics} onToggle={toggle} />
                : <EmptyState title={debounced ? 'No codes matched' : 'Browse by searching'} hint={debounced ? 'Try a broader term such as “computer” or “consulting”.' : 'Type a keyword to search the official NAICS registry. Selected codes update the whole dashboard.'} />}
            </div>
          </div>
          <SourceNote notes={search.meta?.notes} source={search.meta?.source} retrievedAt={search.meta?.retrievedAt} />
        </Panel>

        <Panel className="lg:col-span-3">
          <PanelHeader title="Category → NAICS mappings" subtitle="Suggested starting points, not official classifications"
            info="Agencies code similar work inconsistently. Treat these as a starting set and refine with the registry search." />
          <div className="max-h-[480px] overflow-y-auto p-3">
            <div className="grid gap-2 sm:grid-cols-2">
              {CATEGORIES.filter((c) => c.codes.length).map((c, ci) => (
                <div
                  key={c.id}
                  style={{ ['--tint' as string]: CAT_TINTS[ci % CAT_TINTS.length] }}
                  className={cn(
                    'lift relative overflow-hidden rounded-xl border p-2.5 pl-3 transition-colors',
                    filters.categoryId === c.id
                      ? 'border-[rgb(var(--tint)/.55)] bg-[rgb(var(--tint)/.1)] shadow-e1'
                      : 'border-line card-3d',
                  )}
                >
                  {/* Colour spine makes the 20 categories scannable at a glance. */}
                  <span aria-hidden className="absolute inset-y-0 left-0 w-1 bg-[rgb(var(--tint))]" />
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[11px] font-semibold text-fg">{c.name}</p>
                    <Button size="sm" variant="ghost" onClick={() => patch({ categoryId: c.id, naics: c.codes.map((x) => x.code) })}>Use</Button>
                  </div>
                  <p className="mt-0.5 text-[10px] leading-relaxed text-muted">{c.blurb}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {c.codes.map((code) => (
                      <button type="button" key={code.code} onClick={() => toggle(code.code)} title={code.description}
                        className={cn('rounded-md border px-1.5 py-0.5 text-[10px] tabular transition-colors', filters.naics.includes(code.code) ? 'border-[rgb(var(--tint)/.5)] bg-[rgb(var(--tint)/.16)] text-[rgb(var(--tint))] font-semibold' : 'border-line text-muted hover:border-[rgb(var(--tint)/.4)] hover:text-fg')}>
                        {code.code}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Panel>
      </div>

      <Panel>
        <PanelHeader title="Category comparison" subtitle={`${filters.naics.length} selected code${filters.naics.length === 1 ? '' : 's'} compared on the same period and geography`} />
        <div className="p-3">{compare.loading ? <Skeleton className="h-[280px] w-full" /> : <GroupedCompare data={compare.data ?? []} />}</div>
        {compare.data?.length ? (
          <div className="overflow-x-auto border-t border-line">
            <table className="w-full min-w-[720px] text-left text-[11px]">
              <thead>
                <tr className="border-b border-line bg-surface2/50 text-[10px] uppercase tracking-wider text-muted">
                  <th className="px-3 py-2">NAICS</th><th className="px-3 py-2">Obligations</th><th className="px-3 py-2">Awards</th>
                  <th className="px-3 py-2">Avg award</th><th className="px-3 py-2">Vendors competing</th>
                </tr>
              </thead>
              <tbody>
                {compare.data.map((r) => (
                  <tr key={r.code} className="border-b border-line/60">
                    <td className="tabular px-3 py-2 font-semibold text-fg">{r.code}</td>
                    <td className="tabular px-3 py-2 text-accent">{money(r.obligations)}</td>
                    <td className="tabular px-3 py-2">{num(r.awards)}</td>
                    <td className="tabular px-3 py-2">{money(r.avgAward)}</td>
                    <td className="tabular px-3 py-2">{num(r.vendors)}{r.vendorsPartial ? '+' : ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        <SourceNote notes={compare.meta?.notes} source={compare.meta?.source} retrievedAt={compare.meta?.retrievedAt} />
      </Panel>
    </div>
  );
}
