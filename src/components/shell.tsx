'use client';
import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, Swords, Landmark, Map, Flag, Boxes, Table2, Database, Settings as SettingsIcon,
  RefreshCw, Moon, Sun, Menu, X, Activity,
} from 'lucide-react';
import { useFilters } from './providers';
import { Button, cn } from './ui';
import { dateTime } from '@/lib/format';

const NAV = [
  { href: '/', label: 'Overview', icon: LayoutDashboard },
  { href: '/vendors', label: 'Vendor Competition', icon: Swords },
  { href: '/agencies', label: 'Agency Intelligence', icon: Landmark },
  { href: '/states', label: 'State Analytics', icon: Map },
  { href: '/federal', label: 'Federal Analytics', icon: Flag },
  { href: '/naics', label: 'NAICS Explorer', icon: Boxes },
  { href: '/records', label: 'Procurement Records', icon: Table2 },
  { href: '/sources', label: 'Data Sources', icon: Database },
  { href: '/settings', label: 'Settings', icon: SettingsIcon },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { refresh, lastUpdated, theme, toggleTheme, filters, patch } = useFilters();
  const [open, setOpen] = React.useState(false);
  const [spin, setSpin] = React.useState(false);

  React.useEffect(() => setOpen(false), [pathname]);

  const onRefresh = () => {
    setSpin(true);
    refresh();
    setTimeout(() => setSpin(false), 900);
  };

  return (
    <div className="min-h-screen lg:flex">
      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-60 shrink-0 flex-col border-r border-line bg-surface transition-transform lg:static lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-14 items-center gap-2.5 border-b border-line px-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-accent to-accent2 text-[rgb(7,12,24)]">
            <Activity size={17} strokeWidth={2.6} />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold leading-tight tracking-tight text-fg">GovIntel</p>
            <p className="truncate text-[9px] uppercase tracking-[0.14em] text-muted">Procurement Intelligence</p>
          </div>
          <button className="ml-auto text-muted lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu">
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto p-2.5">
          {NAV.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors',
                  active ? 'bg-accent/10 text-accent' : 'text-muted hover:bg-surface2 hover:text-fg',
                )}
              >
                <Icon size={15} strokeWidth={2} className="shrink-0" />
                <span className="truncate">{item.label}</span>
                {active ? <span className="ml-auto h-1.5 w-1.5 rounded-full bg-accent" /> : null}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-line p-3">
          <p className="text-[10px] leading-relaxed text-muted">
            Data from <span className="text-fg">USAspending.gov</span> and official state open-data portals. No fabricated records.
          </p>
        </div>
      </aside>

      {open ? <div className="fixed inset-0 z-40 bg-black/60 lg:hidden" onClick={() => setOpen(false)} /> : null}

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-line bg-surface/95 px-3 backdrop-blur sm:px-4">
          <button className="text-muted lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu size={19} />
          </button>

          <div className="hidden items-center gap-0.5 rounded-lg border border-line bg-surface2 p-0.5 sm:flex">
            {(['federal', 'state', 'combined'] as const).map((lv) => (
              <button
                key={lv}
                onClick={() => patch({ level: lv })}
                className={cn(
                  'rounded-md px-2.5 py-1 text-[11px] font-medium capitalize transition-colors',
                  filters.level === lv ? 'bg-accent text-[rgb(7,12,24)]' : 'text-muted hover:text-fg',
                )}
              >
                {lv}
              </button>
            ))}
          </div>

          <div className="ml-auto flex items-center gap-2">
            <span className="hidden text-[10px] text-muted md:inline">
              {lastUpdated ? `Updated ${dateTime(lastUpdated)}` : 'Awaiting first load'}
            </span>
            <Button size="sm" onClick={onRefresh} title="Bypass cache and re-query the source APIs">
              <RefreshCw size={12} className={spin ? 'animate-spin' : ''} />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
            <Button size="sm" variant="ghost" onClick={toggleTheme} aria-label="Toggle colour theme">
              {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
            </Button>
          </div>
        </header>

        <main className="panel-glow min-w-0 flex-1 p-3 sm:p-4 lg:p-5">{children}</main>

        <footer className="border-t border-line px-4 py-3">
          <p className="text-[10px] leading-relaxed text-muted">
            GovIntel aggregates official public procurement data. Figures reflect the filters you selected, not the entire government market.
            Verify against the linked source record before making a bid decision.
          </p>
        </footer>
      </div>
    </div>
  );
}
