'use client';
import * as React from 'react';
import { Panel, Skeleton, InfoDot, cn } from './ui';

/** Counts up to the target once, respecting reduced-motion. */
function useCountUp(target: number | null, duration = 700): number {
  const [value, setValue] = React.useState(0);
  const prev = React.useRef(0);

  React.useEffect(() => {
    if (target === null || !Number.isFinite(target)) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setValue(target);
      prev.current = target;
      return;
    }
    const from = prev.current;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(from + (target - from) * eased);
      if (t < 1) raf = requestAnimationFrame(tick);
      else prev.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return value;
}

export function KpiCard({
  label, value, format, loading, hint, suffix, tone = 'default', sub,
}: {
  label: string;
  value: number | null;
  format: (n: number | null) => string;
  loading?: boolean;
  hint?: string;
  suffix?: string;
  tone?: 'default' | 'accent' | 'good' | 'warn';
  sub?: string;
}) {
  const animated = useCountUp(value);
  const tones = { default: 'text-fg', accent: 'text-accent', good: 'text-good', warn: 'text-warn' } as const;

  return (
    <Panel className="animate-fade-up p-3.5">
      <div className="flex items-start justify-between gap-1.5">
        <p className="text-[10px] font-semibold uppercase leading-tight tracking-wider text-muted">{label}</p>
        {hint ? <InfoDot text={hint} /> : null}
      </div>
      {loading ? (
        <Skeleton className="mt-2 h-7 w-24" />
      ) : (
        <p className={cn('tabular mt-1.5 text-xl font-bold leading-none tracking-tight sm:text-[22px]', tones[tone])}>
          {value === null ? '—' : format(animated)}
          {suffix && value !== null ? <span className="ml-0.5 text-sm font-semibold text-muted">{suffix}</span> : null}
        </p>
      )}
      {sub ? <p className="mt-1.5 truncate text-[10px] text-muted">{sub}</p> : null}
    </Panel>
  );
}
