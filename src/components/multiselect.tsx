'use client';
import * as React from 'react';
import { ChevronDown, Search, Check } from 'lucide-react';
import { Button, Input, cn } from './ui';

export interface Option { value: string; label: string; hint?: string }

export function MultiSelect({
  options, selected, onChange, placeholder, searchPlaceholder, emptyLabel, loading, width = 'w-72',
}: {
  options: Option[];
  selected: string[];
  onChange: (next: string[]) => void;
  placeholder: string;
  searchPlaceholder?: string;
  emptyLabel?: string;
  loading?: boolean;
  width?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const [q, setQ] = React.useState('');

  const filtered = React.useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return options.slice(0, 300);
    return options.filter((o) => o.label.toLowerCase().includes(needle) || o.value.toLowerCase().includes(needle)).slice(0, 300);
  }, [options, q]);

  const toggle = (v: string) => onChange(selected.includes(v) ? selected.filter((s) => s !== v) : [...selected, v]);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex h-8 w-full items-center justify-between gap-2 rounded-lg border border-line bg-surface2 px-2.5 text-xs text-fg hover:border-accent/40"
      >
        <span className={cn('truncate', !selected.length && 'text-muted')}>
          {selected.length ? `${selected.length} selected` : placeholder}
        </span>
        <ChevronDown size={13} className="shrink-0 text-muted" />
      </button>

      {open ? (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className={cn('absolute left-0 top-9 z-50 rounded-xl border border-line bg-surface p-2 shadow-panel', width)}>
            <div className="relative mb-2">
              <Search size={12} className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-muted" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={searchPlaceholder ?? 'Search…'} className="pl-7" autoFocus />
            </div>
            <div className="max-h-64 space-y-0.5 overflow-y-auto">
              {loading ? (
                <p className="px-2 py-4 text-center text-[11px] text-muted">Loading…</p>
              ) : filtered.length === 0 ? (
                <p className="px-2 py-4 text-center text-[11px] text-muted">{emptyLabel ?? 'No matches'}</p>
              ) : (
                filtered.map((o) => {
                  const on = selected.includes(o.value);
                  return (
                    <button
                      key={o.value}
                      onClick={() => toggle(o.value)}
                      className={cn('flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left text-[11px] transition-colors', on ? 'bg-accent/10 text-accent' : 'text-fg hover:bg-surface2')}
                    >
                      <span className={cn('mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border', on ? 'border-accent bg-accent text-[rgb(7,12,24)]' : 'border-line')}>
                        {on ? <Check size={9} strokeWidth={3.5} /> : null}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{o.label}</span>
                        {o.hint ? <span className="block truncate text-[10px] text-muted">{o.hint}</span> : null}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
            {selected.length ? (
              <div className="mt-2 flex justify-between border-t border-line pt-2">
                <Button size="sm" variant="ghost" onClick={() => onChange([])}>Clear all</Button>
                <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>Done</Button>
              </div>
            ) : null}
          </div>
        </>
      ) : null}
    </div>
  );
}
