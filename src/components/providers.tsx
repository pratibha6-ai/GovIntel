'use client';
import * as React from 'react';
import { defaultFilters, parseFilters, serializeFilters } from '@/lib/filters';
import type { Filters, SourceMeta } from '@/lib/types';

interface Ctx {
  filters: Filters;
  patch: (p: Partial<Filters>) => void;
  reset: () => void;
  qs: string;
  refresh: () => void;
  refreshToken: number;
  lastUpdated: number | null;
  reportUpdate: (ts: number) => void;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  ready: boolean;
}

const FilterContext = React.createContext<Ctx | null>(null);

export function useFilters(): Ctx {
  const c = React.useContext(FilterContext);
  if (!c) throw new Error('useFilters must be used inside <Providers>');
  return c;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [filters, setFilters] = React.useState<Filters>(() => defaultFilters());
  const [refreshToken, setRefreshToken] = React.useState(0);
  const [lastUpdated, setLastUpdated] = React.useState<number | null>(null);
  const [theme, setTheme] = React.useState<'dark' | 'light'>('dark');
  const [ready, setReady] = React.useState(false);

  // Hydrate from the URL once on mount (avoids useSearchParams' Suspense needs).
  React.useEffect(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      if ([...sp.keys()].length) setFilters(parseFilters(sp));
      setTheme(document.documentElement.classList.contains('light') ? 'light' : 'dark');
    } catch {
      /* ignore */
    }
    setReady(true);
  }, []);

  const patch = React.useCallback((p: Partial<Filters>) => {
    setFilters((prev) => {
      const next = { ...prev, ...p };
      try {
        const qs = serializeFilters(next);
        window.history.replaceState(null, '', qs ? `${window.location.pathname}?${qs}` : window.location.pathname);
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const reset = React.useCallback(() => {
    const d = defaultFilters();
    setFilters(d);
    try {
      window.history.replaceState(null, '', window.location.pathname);
    } catch {
      /* ignore */
    }
  }, []);

  const refresh = React.useCallback(() => setRefreshToken((t) => t + 1), []);

  const reportUpdate = React.useCallback((ts: number) => {
    setLastUpdated((prev) => (prev && prev > ts ? prev : ts));
  }, []);

  const toggleTheme = React.useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      document.documentElement.classList.toggle('light', next === 'light');
      try {
        localStorage.setItem('govintel-theme', next);
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const qs = React.useMemo(() => serializeFilters(filters), [filters]);

  const value = React.useMemo<Ctx>(
    () => ({ filters, patch, reset, qs, refresh, refreshToken, lastUpdated, reportUpdate, theme, toggleTheme, ready }),
    [filters, patch, reset, qs, refresh, refreshToken, lastUpdated, reportUpdate, theme, toggleTheme, ready],
  );

  return <FilterContext.Provider value={value}>{children}</FilterContext.Provider>;
}

export interface ApiState<T> {
  data: T | null;
  meta: SourceMeta | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
}

/** Fetches an internal API route with the active filters applied. */
export function useApi<T>(path: string, extra?: Record<string, string | number | boolean | null | undefined>, opts?: { skip?: boolean }): ApiState<T> {
  const { qs, refreshToken, reportUpdate, ready } = useFilters();
  const [state, setState] = React.useState<{ data: T | null; meta: SourceMeta | null; loading: boolean; error: string | null }>({
    data: null, meta: null, loading: true, error: null,
  });
  const [localToken, setLocalToken] = React.useState(0);

  const extraKey = JSON.stringify(extra ?? {});
  const skip = opts?.skip ?? false;

  React.useEffect(() => {
    if (!ready || skip) {
      if (skip) setState((s) => ({ ...s, loading: false }));
      return;
    }
    const ctrl = new AbortController();
    setState((s) => ({ ...s, loading: true, error: null }));

    const params = new URLSearchParams(qs);
    const ex = JSON.parse(extraKey) as Record<string, string | number | boolean | null | undefined>;
    for (const [k, v] of Object.entries(ex)) if (v !== null && v !== undefined && v !== '') params.set(k, String(v));
    if (refreshToken > 0) params.set('refresh', '1');

    fetch(`${path}?${params.toString()}`, { signal: ctrl.signal })
      .then(async (res) => {
        const json = await res.json().catch(() => ({ error: `Malformed response from ${path}` }));
        if (!res.ok) throw new Error(json.error ?? `Request failed (${res.status})`);
        return json as { data: T; meta: SourceMeta };
      })
      .then((json) => {
        setState({ data: json.data, meta: json.meta, loading: false, error: null });
        if (json.meta?.retrievedAt) reportUpdate(json.meta.retrievedAt);
      })
      .catch((err: Error) => {
        if (err.name === 'AbortError') return;
        setState({ data: null, meta: null, loading: false, error: err.message });
      });

    return () => ctrl.abort();
  }, [path, qs, extraKey, refreshToken, localToken, reportUpdate, ready, skip]);

  return { ...state, reload: () => setLocalToken((t) => t + 1) };
}
