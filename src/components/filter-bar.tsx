'use client';
import * as React from 'react';
import { SlidersHorizontal, RotateCcw, Plus, Bookmark, Download } from 'lucide-react';
import { useFilters, useApi } from './providers';
import { Button, Input, Label, Select, Panel, Chip, Badge, cn, InfoDot } from './ui';
import { MultiSelect, type Option } from './multiselect';
import { CATEGORIES, CATEGORY_BY_ID, CONTRACT_TYPES, describeNaics, STATE_KEYWORD } from '@/lib/naics-catalog';
import { STATE_GEO } from '@/lib/geo';
import { latestCompleteFiscalYear } from '@/lib/filters';
import type { NaicsNode } from '@/lib/usaspending';

const FY_MAX = latestCompleteFiscalYear();
const FY_OPTIONS = Array.from({ length: FY_MAX - 2008 + 1 }, (_, i) => FY_MAX - i);

interface SavedPreset { name: string; category: string; naics: string[]; states: string[]; agencies: string[] }

/** Flattens the NAICS registry tree into selectable 6-digit-ish leaves. */
function flatten(nodes: NaicsNode[], out: Option[] = [], depth = 0): Option[] {
  for (const n of nodes) {
    out.push({ value: n.naics, label: `${n.naics} — ${n.naics_description}`, hint: depth > 0 ? `${'· '.repeat(depth)}tier ${n.naics.length}` : undefined });
    if (n.children?.length) flatten(n.children, out, depth + 1);
  }
  return out;
}

export function FilterBar({ showExport = false }: { showExport?: boolean }) {
  const { filters, patch, reset, qs } = useFilters();
  const [advanced, setAdvanced] = React.useState(false);
  const [naicsQuery, setNaicsQuery] = React.useState('');
  const [customCode, setCustomCode] = React.useState('');
  const [presets, setPresets] = React.useState<SavedPreset[]>([]);

  React.useEffect(() => {
    try {
      const raw = localStorage.getItem('govintel-presets');
      if (raw) setPresets(JSON.parse(raw) as SavedPreset[]);
    } catch { /* ignore */ }
  }, []);

  const agencyList = useApi<{ agency_name: string }[]>('/api/agencies', { list: 1 });
  const naicsSearch = useApi<{ results: NaicsNode[] }>('/api/naics', { q: naicsQuery || undefined }, { skip: !naicsQuery });

  const category = CATEGORY_BY_ID[filters.categoryId];
  const naicsOptions = React.useMemo<Option[]>(() => {
    const base: Option[] = [];
    const seen = new Set<string>();
    for (const c of category?.codes ?? []) {
      base.push({ value: c.code, label: `${c.code} — ${c.description}`, hint: 'suggested for this category' });
      seen.add(c.code);
    }
    for (const code of filters.naics) {
      if (!seen.has(code)) {
        base.push({ value: code, label: `${code}${describeNaics(code) ? ` — ${describeNaics(code)}` : ''}`, hint: 'selected' });
        seen.add(code);
      }
    }
    if (naicsSearch.data?.results?.length) {
      for (const o of flatten(naicsSearch.data.results)) if (!seen.has(o.value)) { base.push(o); seen.add(o.value); }
    }
    return base;
  }, [category, filters.naics, naicsSearch.data]);

  const agencyOptions = React.useMemo<Option[]>(
    () => (agencyList.data ?? []).map((a) => ({ value: a.agency_name, label: a.agency_name })),
    [agencyList.data],
  );
  const stateOptions = React.useMemo<Option[]>(() => STATE_GEO.map((s) => ({ value: s.code, label: `${s.code} — ${s.name}` })), []);

  const onCategory = (id: string) => {
    const codes = CATEGORY_BY_ID[id]?.codes.map((c) => c.code) ?? [];
    patch({ categoryId: id, naics: codes });
  };

  const addCustom = () => {
    const code = customCode.trim();
    if (/^\d{2,6}$/.test(code) && !filters.naics.includes(code)) {
      patch({ naics: [...filters.naics, code] });
      setCustomCode('');
    }
  };

  const savePreset = () => {
    const name = window.prompt('Name this filter preset', `${category?.name ?? 'Custom'} • FY${filters.fyStart}–${filters.fyEnd}`);
    if (!name) return;
    const next = [{ name, category: filters.categoryId, naics: filters.naics, states: filters.states, agencies: filters.agencies }, ...presets].slice(0, 12);
    setPresets(next);
    try { localStorage.setItem('govintel-presets', JSON.stringify(next)); } catch { /* ignore */ }
    void fetch('/api/saved-filters', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, category: filters.categoryId, naics: filters.naics, states: filters.states, agencies: filters.agencies }),
    }).catch(() => undefined);
  };

  const applyPreset = (p: SavedPreset) => patch({ categoryId: p.category, naics: p.naics, states: p.states, agencies: p.agencies });

  const stateKeyword = filters.keyword ?? STATE_KEYWORD[filters.categoryId] ?? null;

  return (
    <Panel className="mb-4">
      <div className="grid gap-3 p-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
        <div className="sm:col-span-2 xl:col-span-2">
          <Label>Business category</Label>
          <Select value={filters.categoryId} onChange={(e) => onCategory(e.target.value)}>
            {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </div>

        <div className="sm:col-span-2 xl:col-span-2">
          <Label>
            NAICS codes <span className="normal-case text-muted/70">({filters.naics.length} active)</span>
          </Label>
          <MultiSelect
            options={naicsOptions}
            selected={filters.naics}
            onChange={(naics) => patch({ naics })}
            placeholder="Select NAICS codes"
            searchPlaceholder="Search official NAICS registry…"
            emptyLabel={naicsQuery ? 'No codes matched' : 'Type to search the registry'}
            loading={naicsSearch.loading && Boolean(naicsQuery)}
            width="w-96"
          />
        </div>

        <div>
          <Label>Fiscal year from</Label>
          <Select value={filters.fyStart} onChange={(e) => patch({ fyStart: Number(e.target.value) })}>
            {FY_OPTIONS.map((y) => <option key={y} value={y}>FY{y}</option>)}
          </Select>
        </div>

        <div>
          <Label>Fiscal year to</Label>
          <Select value={filters.fyEnd} onChange={(e) => patch({ fyEnd: Number(e.target.value) })}>
            {FY_OPTIONS.map((y) => <option key={y} value={y}>FY{y}</option>)}
          </Select>
        </div>
      </div>

      {/* NAICS registry search + custom codes */}
      <div className="flex flex-wrap items-end gap-2 border-t border-line px-3 py-2.5">
        <div className="min-w-[200px] flex-1">
          <Label>Search official NAICS registry</Label>
          <Input value={naicsQuery} onChange={(e) => setNaicsQuery(e.target.value)} placeholder="e.g. computer, engineering, temporary help" />
        </div>
        <div className="w-40">
          <Label>Add custom code</Label>
          <div className="flex gap-1">
            <Input value={customCode} onChange={(e) => setCustomCode(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addCustom()} placeholder="2–6 digits" inputMode="numeric" />
            <Button size="md" onClick={addCustom} aria-label="Add NAICS code"><Plus size={13} /></Button>
          </div>
        </div>
        <Button size="md" variant={advanced ? 'primary' : 'outline'} onClick={() => setAdvanced((a) => !a)}>
          <SlidersHorizontal size={13} /> Advanced
        </Button>
        <Button size="md" variant="ghost" onClick={savePreset}><Bookmark size={13} /> Save</Button>
        <Button size="md" variant="ghost" onClick={reset}><RotateCcw size={13} /> Reset</Button>
        {showExport ? (
          <a href={`/api/export?${qs}&max=500`} download>
            <Button size="md" variant="primary"><Download size={13} /> Export CSV</Button>
          </a>
        ) : null}
      </div>

      {advanced ? (
        <div className="grid gap-3 border-t border-line bg-surface2/40 p-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Label>Place of performance</Label>
            <MultiSelect options={stateOptions} selected={filters.states} onChange={(states) => patch({ states })} placeholder="All states" searchPlaceholder="Search states…" />
          </div>
          <div>
            <Label>Awarding agency</Label>
            <MultiSelect options={agencyOptions} selected={filters.agencies} onChange={(agencies) => patch({ agencies })} placeholder="All agencies" searchPlaceholder="Search agencies…" loading={agencyList.loading} width="w-80" />
          </div>
          <div>
            <Label>Vendor contains</Label>
            <Input value={filters.vendor ?? ''} onChange={(e) => patch({ vendor: e.target.value || null })} placeholder="e.g. Booz Allen" />
          </div>
          <div>
            <Label>Keyword <InfoDot text="Applied to federal award descriptions, and used to narrow state datasets which carry no NAICS codes." /></Label>
            <Input value={filters.keyword ?? ''} onChange={(e) => patch({ keyword: e.target.value || null })} placeholder={stateKeyword ?? 'e.g. cloud migration'} />
          </div>
          <div>
            <Label>Award value min (USD)</Label>
            <Input type="number" value={filters.awardMin ?? ''} onChange={(e) => patch({ awardMin: e.target.value ? Number(e.target.value) : null })} placeholder="0" />
          </div>
          <div>
            <Label>Award value max (USD)</Label>
            <Input type="number" value={filters.awardMax ?? ''} onChange={(e) => patch({ awardMax: e.target.value ? Number(e.target.value) : null })} placeholder="No limit" />
          </div>
          <div>
            <Label>Award date from <span className="normal-case">(overrides FY)</span></Label>
            <Input type="date" value={filters.dateFrom ?? ''} onChange={(e) => patch({ dateFrom: e.target.value || null })} />
          </div>
          <div>
            <Label>Award date to</Label>
            <Input type="date" value={filters.dateTo ?? ''} onChange={(e) => patch({ dateTo: e.target.value || null })} />
          </div>

          <div className="sm:col-span-2">
            <Label>Contract type</Label>
            <div className="flex flex-wrap gap-1.5">
              {CONTRACT_TYPES.map((t) => {
                const on = filters.awardTypes.includes(t.code);
                return (
                  <button type="button"
                    key={t.code}
                    onClick={() => patch({ awardTypes: on ? filters.awardTypes.filter((c) => c !== t.code) : [...filters.awardTypes, t.code] })}
                    className={cn('rounded-md border px-2 py-1 text-[11px] transition-colors', on ? 'border-accent/40 bg-accent/10 text-accent' : 'border-line bg-surface text-muted hover:text-fg')}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-[10px] leading-relaxed text-muted">
              Parent IDV vehicles are excluded by default so ceiling values are never mixed with order-level spend.
            </p>
          </div>

          <div className="sm:col-span-2">
            <Label>Small business</Label>
            <button type="button"
              onClick={() => patch({ setAsideOnly: !filters.setAsideOnly })}
              className={cn('flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-[11px] transition-colors', filters.setAsideOnly ? 'border-good/40 bg-good/10 text-good' : 'border-line bg-surface text-muted hover:text-fg')}
            >
              <span className={cn('h-3 w-3 rounded-sm border', filters.setAsideOnly ? 'border-good bg-good' : 'border-line')} />
              Only awards with a small-business set-aside
            </button>
            <p className="mt-1.5 text-[10px] leading-relaxed text-muted">
              Filters on FAR set-aside codes. A vendor can be small without a set-aside, so this is a floor, not a census of small-business awards.
            </p>
          </div>

          {presets.length ? (
            <div className="sm:col-span-2 lg:col-span-4">
              <Label>Saved selections</Label>
              <div className="flex flex-wrap gap-1.5">
                {presets.map((p, i) => (
                  <button type="button" key={i} onClick={() => applyPreset(p)} className="rounded-md border border-line bg-surface px-2 py-1 text-[11px] text-muted transition-colors hover:border-accent/40 hover:text-accent">
                    {p.name}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      <ActiveChips />
    </Panel>
  );
}

function ActiveChips() {
  const { filters, patch } = useFilters();
  const category = CATEGORY_BY_ID[filters.categoryId];

  return (
    <div className="flex flex-wrap items-center gap-1.5 border-t border-line px-3 py-2">
      <Badge tone="accent">{filters.level}</Badge>
      {category ? <Chip>{category.name}</Chip> : null}
      <Chip>FY{Math.min(filters.fyStart, filters.fyEnd)}–FY{Math.max(filters.fyStart, filters.fyEnd)}</Chip>
      {filters.naics.map((code) => (
        <Chip key={code} onRemove={() => patch({ naics: filters.naics.filter((c) => c !== code) })}>
          <span className="tabular font-medium">{code}</span>
          <span className="hidden text-muted sm:inline">{describeNaics(code) ? `· ${describeNaics(code)!.slice(0, 28)}` : ''}</span>
        </Chip>
      ))}
      {filters.states.map((s) => <Chip key={s} onRemove={() => patch({ states: filters.states.filter((x) => x !== s) })}>{s}</Chip>)}
      {filters.agencies.map((a) => <Chip key={a} onRemove={() => patch({ agencies: filters.agencies.filter((x) => x !== a) })}>{a.length > 28 ? `${a.slice(0, 28)}…` : a}</Chip>)}
      {filters.vendor ? <Chip onRemove={() => patch({ vendor: null })}>Vendor: {filters.vendor}</Chip> : null}
      {filters.keyword ? <Chip onRemove={() => patch({ keyword: null })}>“{filters.keyword}”</Chip> : null}
      {filters.setAsideOnly ? <Chip onRemove={() => patch({ setAsideOnly: false })}>Set-asides only</Chip> : null}
      {!filters.naics.length ? <span className="text-[10px] text-warn">No NAICS selected — results cover all industries.</span> : null}
    </div>
  );
}
