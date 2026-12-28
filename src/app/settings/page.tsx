'use client';
import * as React from 'react';
import { Settings as SettingsIcon, Trash2, Activity, ShieldCheck } from 'lucide-react';
import { useApi, useFilters } from '@/components/providers';
import { Panel, PanelHeader, Button, Badge, Skeleton, Label, cn } from '@/components/ui';
import { num, dateTime } from '@/lib/format';

interface Health {
  status: string;
  usaspending: { ok: boolean; ms: number; error?: string };
  sam: { configured: boolean };
  database: { configured: boolean; reachable: boolean; error: string | null; tables: Record<string, number> };
  cache: { entries: number; dbBacked: boolean; defaultTtlSeconds: number };
  checkedAt: string;
}

const RULES = [
  'Only official government sources are queried: USAspending.gov, SAM.gov and state open-data portals.',
  'No contract record is ever generated, estimated or back-filled. Missing fields render as “not published”.',
  'Federal and state datasets stay visually and numerically separate; they are never summed into one headline figure.',
  'Every record links to its official source record.',
  'Contract ceiling value is never treated as spending. Period figures use transaction obligations.',
  'Award-level totals and transaction obligations are kept distinct so parent vehicles and orders are not double counted.',
  'Market share and HHI are computed over your filtered slice and the retrieved vendor set, and both are labelled as such.',
  'An award end date is never presented as evidence of an upcoming recompete.',
  'Set-aside metrics reflect FAR set-aside codes, not a census of small-business vendors.',
  'Prime recipients only — subcontractor awards are out of scope and labelled as such.',
];

export default function SettingsPage() {
  const { theme, toggleTheme, reset, filters } = useFilters();
  const health = useApi<Health>('/api/health');
  const [presets, setPresets] = React.useState<{ name: string }[]>([]);

  React.useEffect(() => {
    try {
      const raw = localStorage.getItem('govintel-presets');
      if (raw) setPresets(JSON.parse(raw));
    } catch { /* ignore */ }
  }, []);

  const clearPresets = () => {
    try { localStorage.removeItem('govintel-presets'); } catch { /* ignore */ }
    setPresets([]);
  };

  return (
    <div className="mx-auto max-w-[1100px]">
      <header className="mb-4 flex items-center gap-2">
        <SettingsIcon size={18} className="text-accent" />
        <div>
          <h1 className="text-lg font-bold tracking-tight text-fg">Settings</h1>
          <p className="mt-0.5 text-xs text-muted">Appearance, saved selections, diagnostics and the integrity rules this platform follows.</p>
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel>
          <PanelHeader title="Appearance" />
          <div className="flex items-center justify-between p-3.5">
            <div>
              <p className="text-xs font-medium text-fg">Colour theme</p>
              <p className="text-[10px] text-muted">Dark is tuned for long analytical sessions.</p>
            </div>
            <Button onClick={toggleTheme}>{theme === 'dark' ? 'Switch to light' : 'Switch to dark'}</Button>
          </div>
        </Panel>

        <Panel>
          <PanelHeader title="Current filter state" />
          <div className="space-y-1.5 p-3.5">
            <p className="text-[11px] text-muted">Level: <span className="text-fg">{filters.level}</span></p>
            <p className="text-[11px] text-muted">Category: <span className="text-fg">{filters.categoryId}</span></p>
            <p className="text-[11px] text-muted">NAICS: <span className="tabular text-fg">{filters.naics.join(', ') || 'none'}</span></p>
            <p className="text-[11px] text-muted">Period: <span className="text-fg">FY{filters.fyStart}–FY{filters.fyEnd}</span></p>
            <Button className="mt-2" onClick={reset}>Reset all filters</Button>
          </div>
        </Panel>

        <Panel>
          <PanelHeader title="Saved selections" subtitle="Stored in this browser; mirrored to Postgres when configured"
            right={presets.length ? <Button size="sm" variant="danger" onClick={clearPresets}><Trash2 size={11} /> Clear</Button> : undefined} />
          <div className="p-3.5">
            {presets.length ? (
              <ul className="space-y-1">{presets.map((p, i) => <li key={i} className="text-[11px] text-fg">• {p.name}</li>)}</ul>
            ) : (
              <p className="text-[11px] text-muted">No saved selections yet. Use “Save” in the filter bar to store a frequently used NAICS set.</p>
            )}
          </div>
        </Panel>

        <Panel>
          <PanelHeader title="System diagnostics" right={<Button size="sm" onClick={health.reload}><Activity size={11} /> Re-check</Button>} />
          {health.loading ? <Skeleton className="m-3.5 h-32" /> : health.data ? (
            <div className="space-y-2 p-3.5">
              <Row label="Overall" value={<Badge tone={health.data.status === 'ok' ? 'good' : 'warn'}>{health.data.status}</Badge>} />
              <Row label="USAspending API" value={health.data.usaspending.ok ? <Badge tone="good">{health.data.usaspending.ms} ms</Badge> : <Badge tone="bad">unreachable</Badge>} />
              <Row label="SAM.gov key" value={health.data.sam.configured ? <Badge tone="good">configured</Badge> : <Badge tone="warn">not configured</Badge>} />
              <Row label="Database" value={!health.data.database.configured ? <Badge>optional — not set</Badge> : health.data.database.reachable ? <Badge tone="good">connected</Badge> : <Badge tone="bad">unreachable</Badge>} />
              <Row label="Cache entries" value={<span className="tabular text-[11px] text-fg">{num(health.data.cache.entries)}</span>} />
              <Row label="Checked" value={<span className="text-[10px] text-muted">{dateTime(health.data.checkedAt)}</span>} />
              {health.data.usaspending.error ? <p className="text-[10px] text-bad">{health.data.usaspending.error}</p> : null}
            </div>
          ) : <p className="p-3.5 text-[11px] text-muted">Diagnostics unavailable.</p>}
        </Panel>
      </div>

      <Panel className="mt-4">
        <PanelHeader title="Data integrity rules" subtitle="Enforced in code, not just documented" />
        <ul className="grid gap-2 p-3.5 sm:grid-cols-2">
          {RULES.map((r, i) => (
            <li key={i} className="flex gap-2">
              <ShieldCheck size={13} className="mt-0.5 shrink-0 text-good" />
              <span className="text-[11px] leading-relaxed text-muted">{r}</span>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-[11px] text-muted">{label}</span>
      {value}
    </div>
  );
}
