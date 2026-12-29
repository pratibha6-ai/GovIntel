'use client';
import * as React from 'react';
import { ArrowUpDown, ExternalLink, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button, Input, Badge, cn, EmptyState } from './ui';

export interface Column<T> {
  key: string;
  header: string;
  sortable?: boolean;
  width?: string;
  /** Set false to let this cell wrap (default: single line). */
  nowrap?: boolean;
  align?: 'left' | 'right';
  render: (row: T) => React.ReactNode;
  /** Plain value used by the client-side search box. */
  searchValue?: (row: T) => string;
}

export function DataTable<T>({
  rows, columns, loading, page, hasNext, onPage, sort, order, onSort, searchable = true, emptyTitle = 'No records', emptyHint,
}: {
  rows: T[];
  columns: Column<T>[];
  loading?: boolean;
  page?: number;
  hasNext?: boolean;
  onPage?: (p: number) => void;
  sort?: string;
  order?: 'asc' | 'desc';
  onSort?: (key: string) => void;
  searchable?: boolean;
  emptyTitle?: string;
  emptyHint?: string;
}) {
  const [q, setQ] = React.useState('');

  const filtered = React.useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return rows;
    return rows.filter((r) =>
      columns.some((c) => {
        const v = c.searchValue?.(r);
        return v ? v.toLowerCase().includes(needle) : false;
      }),
    );
  }, [rows, q, columns]);

  return (
    <div>
      {searchable ? (
        <div className="flex items-center gap-2 border-b border-line px-3 py-2">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter loaded rows…" className="max-w-xs" />
          <span className="text-[10px] text-muted">
            {filtered.length} of {rows.length} loaded rows
          </span>
        </div>
      ) : null}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[1180px] border-collapse text-left">
          <thead>
            <tr className="well sticky top-0 z-10 border-b border-line">
              {columns.map((c) => (
                <th key={c.key} className={cn('whitespace-nowrap px-3 py-2.5 text-[10px] font-semibold uppercase tracking-wider text-muted', c.align === 'right' && 'text-right', c.width)}>
                  {c.sortable && onSort ? (
                    <button type="button" onClick={() => onSort(c.key)} className={cn('inline-flex items-center gap-1 transition-colors hover:text-fg', sort === c.key && 'text-accent')}>
                      {c.header}
                      <ArrowUpDown size={10} />
                      {sort === c.key ? <span className="text-[9px]">{order === 'asc' ? '▲' : '▼'}</span> : null}
                    </button>
                  ) : (
                    c.header
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 8 }).map((_, i) => (
                <tr key={i} className="border-b border-line/60">
                  {columns.map((c) => (
                    <td key={c.key} className="px-3 py-2.5">
                      <div className="h-3 w-full animate-pulse rounded bg-surface2" />
                    </td>
                  ))}
                </tr>
              ))
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={columns.length}>
                  <EmptyState title={emptyTitle} hint={emptyHint} />
                </td>
              </tr>
            ) : (
              filtered.map((row, i) => (
                <tr key={i} className="border-b border-line/60 transition-colors hover:bg-surface2/40">
                  {columns.map((c) => (
                    <td key={c.key} className={cn('px-3 py-2.5 align-middle text-[11px] text-fg', c.nowrap !== false && 'whitespace-nowrap', c.align === 'right' && 'text-right tabular')}>
                      {c.render(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {onPage && page ? (
        <div className="flex items-center justify-between border-t border-line px-3 py-2">
          <span className="text-[10px] text-muted">Page {page}</span>
          <div className="flex gap-1.5">
            <Button size="sm" disabled={page <= 1 || loading} onClick={() => onPage(page - 1)}><ChevronLeft size={12} /> Prev</Button>
            <Button size="sm" disabled={!hasNext || loading} onClick={() => onPage(page + 1)}>Next <ChevronRight size={12} /></Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function SourceLink({ href, label = 'Open record' }: { href: string | null; label?: string }) {
  if (!href) return <span className="text-muted">—</span>;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-accent transition-colors hover:text-accent2">
      {label}
      <ExternalLink size={10} />
    </a>
  );
}

export function Missing() {
  return <Badge className="whitespace-nowrap">not published</Badge>;
}
