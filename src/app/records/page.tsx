'use client';
import * as React from 'react';
import { Table2, Download } from 'lucide-react';
import { FilterBar } from '@/components/filter-bar';
import { useApi, useFilters } from '@/components/providers';
import { Panel, PanelHeader, SourceNote, ErrorPanel, Badge } from '@/components/ui';
import { DataTable, SourceLink, Missing, type Column } from '@/components/data-table';
import { money, shortDate, truncate, humanize } from '@/lib/format';
import type { AwardRow } from '@/lib/types';

export default function RecordsPage() {
  const { filters, qs } = useFilters();
  const [page, setPage] = React.useState(1);
  const [sort, setSort] = React.useState('amount');
  const [order, setOrder] = React.useState<'asc' | 'desc'>('desc');

  React.useEffect(() => setPage(1), [filters]);

  const { data, meta, loading, error, reload } = useApi<{ rows: AwardRow[]; hasNext: boolean; page: number }>('/api/records', { page, sort, order, limit: 25 });

  const onSort = (key: string) => {
    if (key === sort) setOrder(order === 'asc' ? 'desc' : 'asc');
    else { setSort(key); setOrder('desc'); }
    setPage(1);
  };

  const columns: Column<AwardRow>[] = [
    { key: 'awardId', header: 'Award ID', sortable: true, render: (r) => <span className="tabular font-medium">{r.awardId}</span>, searchValue: (r) => r.awardId },
    { key: 'description', header: 'Contract title', width: 'min-w-[230px]', render: (r) => (r.description ? <span title={r.description}>{truncate(r.description, 46)}</span> : <Missing />), searchValue: (r) => r.description ?? '' },
    { key: 'recipient', header: 'Vendor', sortable: true, width: 'min-w-[190px]', render: (r) => <span className="font-medium text-fg" title={r.recipient}>{truncate(r.recipient, 28)}</span>, searchValue: (r) => r.recipient },
    { key: 'agency', header: 'Agency', sortable: true, width: 'min-w-[170px]', render: (r) => <span className="text-muted" title={r.agency}>{truncate(r.agency, 24)}</span>, searchValue: (r) => r.agency },
    { key: 'naics', header: 'NAICS', render: (r) => (r.naics ? <span className="tabular" title={r.naicsDescription ?? ''}>{r.naics}</span> : <Missing />), searchValue: (r) => r.naics ?? '' },
    { key: 'amount', header: 'Award amount', sortable: true, align: 'right', render: (r) => (r.amount != null ? <span className="text-accent">{money(r.amount)}</span> : <Missing />) },
    { key: 'startDate', header: 'Start', sortable: true, render: (r) => (r.startDate ? shortDate(r.startDate) : <Missing />) },
    { key: 'endDate', header: 'End', sortable: true, render: (r) => (r.endDate ? shortDate(r.endDate) : <Missing />) },
    { key: 'state', header: 'State', render: (r) => r.state ?? <Missing />, searchValue: (r) => r.state ?? '' },
    { key: 'setAside', header: 'Set-aside', render: (r) => (r.setAside ? <Badge tone="good" className="whitespace-nowrap">{humanize(r.setAside)}</Badge> : <Missing />) },
    { key: 'source', header: 'Source', render: (r) => <span className="text-[10px] text-muted">{r.source}</span> },
    { key: 'link', header: 'Official record', render: (r) => <SourceLink href={r.sourceUrl} /> },
  ];

  return (
    <div className="mx-auto max-w-[1700px]">
      <header className="mb-4 flex items-center gap-2">
        <Table2 size={18} className="text-accent" />
        <div>
          <h1 className="text-lg font-bold tracking-tight text-fg">Procurement Records</h1>
          <p className="mt-0.5 text-xs text-muted">Every row traces back to an official government record. Nothing is synthesised.</p>
        </div>
      </header>

      <FilterBar showExport />
      {error ? <ErrorPanel message={error} onRetry={reload} /> : null}

      <Panel>
        <PanelHeader
          title="Award records"
          subtitle={filters.level === 'state' ? 'Live rows from integrated state open-data portals' : 'Live rows from the USAspending award search API'}
          right={
            <a href={`/api/export?${qs}&max=1000`} download>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-[rgb(7,12,24)] transition-colors hover:bg-accent/85">
                <Download size={12} /> Export filtered CSV
              </span>
            </a>
          }
        />
        <DataTable
          rows={data?.rows ?? []}
          columns={columns}
          loading={loading}
          page={page}
          hasNext={data?.hasNext}
          onPage={setPage}
          sort={sort}
          order={order}
          onSort={filters.level === 'state' ? undefined : onSort}
          emptyTitle="No award records"
          emptyHint="No awards matched these filters. Widen the fiscal-year range, remove NAICS codes, or clear the award-value bounds."
        />
        <SourceNote notes={meta?.notes} source={meta?.source} retrievedAt={meta?.retrievedAt} fromCache={meta?.fromCache} />
      </Panel>
    </div>
  );
}
