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
  { href: '/overview', label: 'Overview', icon: LayoutDashboard, tint: 'var(--accent)' },
  { href: '/vendors', label: 'Vendor Competition', icon: Swords, tint: 'var(--violet)' },
  { href: '/agencies', label: 'Agency Intelligence', icon: Landmark, tint: 'var(--pink)' },
  { href: '/states', label: 'State Analytics', icon: Map, tint: 'var(--good)' },
  { href: '/federal', label: 'Federal Analytics', icon: Flag, tint: 'var(--accent2)' },
  { href: '/naics', label: 'NAICS Explorer', icon: Boxes, tint: 'var(--warn)' },
  { href: '/records', label: 'Procurement Records', icon: Table2, tint: 'var(--accent)' },
  { href: '/sources', label: 'Data Sources', icon: Database, tint: 'var(--violet)' },
  { href: '/settings', label: 'Settings', icon: SettingsIcon, tint: 'var(--muted)' },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  // The landing page is a standalone marketing surface: no sidebar, no filter
  // chrome, and no data fetching, so it paints instantly even when the
  // upstream government APIs are slow.
  if (pathname === '/') return <>{children}</>;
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
          'fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col border-r border-line bg-surface/95 shadow-e2 backdrop-blur-sm transition-transform lg:static lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-16 items-center gap-2.5 border-b border-line px-4">
          <div
            className="chip-3d flex h-9 w-9 items-center justify-center rounded-xl text-white"
            style={{ ['--tint' as string]: 'var(--accent)' }}
          >
            <Activity size={18} strokeWidth={2.6} />
          </div>
          <div className="min-w-0">
            <p className="grad-text text-[15px] font-extrabold leading-tight tracking-tight">GovIntel</p>
            <p className="truncate text-[9px] uppercase tracking-[0.14em] text-muted">Procurement Intelligence</p>
          </div>
          <button type="button" className="ml-auto text-muted lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu">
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
                aria-current={active ? 'page' : undefined}
                style={{ ['--tint' as string]: item.tint }}
                className={cn(
                  'group relative flex items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-xs font-medium transition-all duration-150',
                  active
                    ? 'bg-[rgb(var(--tint)/.14)] text-fg shadow-e1 ring-1 ring-[rgb(var(--tint)/.4)]'
                    : 'text-muted hover:bg-surface2 hover:text-fg',
                )}
              >
                <span
                  className={cn(
                    'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-all',
                    active
                      ? 'chip-3d text-white'
                      : 'bg-surface3 text-muted group-hover:text-[rgb(var(--tint))]',
                  )}
                >
                  <Icon size={14} strokeWidth={2.2} />
                </span>
                <span className="truncate">{item.label}</span>
                {active ? (
                  <span className="ml-auto h-5 w-1 rounded-full bg-[rgb(var(--tint))] shadow-[0_0_8px_rgb(var(--tint)/.8)]" />
                ) : null}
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

      {open ? <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden" onClick={() => setOpen(false)} /> : null}

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-line bg-surface/85 px-3 shadow-e1 backdrop-blur-md sm:px-4">
          <button type="button" className="text-muted lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu size={19} />
          </button>

          <div className="well hidden items-center gap-0.5 rounded-xl border border-line p-1 sm:flex">
            {(['federal', 'state', 'combined'] as const).map((lv) => (
              <button type="button"
                key={lv}
                onClick={() => patch({ level: lv })}
                aria-pressed={filters.level === lv}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-[11px] font-semibold capitalize transition-all duration-150',
                  filters.level === lv
                    ? 'bg-grad-accent text-white shadow-e1'
                    : 'text-muted hover:bg-surface2 hover:text-fg',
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
            <Button
              size="sm"
              variant="outline"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className={theme === 'dark' ? 'text-warn hover:text-warn' : 'text-violet hover:text-violet'}
            >
              {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
              <span className="hidden sm:inline">{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </Button>
          </div>
        </header>

        <main className="min-w-0 flex-1 p-3 sm:p-4 lg:p-5">{children}</main>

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
