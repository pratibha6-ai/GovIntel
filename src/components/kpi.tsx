'use client';
import * as React from 'react';
import { Skeleton, InfoDot, cn } from './ui';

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

/**
 * Each KPI owns a hue so the eight tiles read as a palette rather than a grid
 * of identical boxes. `--tint` drives the aura, the icon chip and the value
 * colour, so one token changes all three together.
 */
export type KpiTone = 'blue' | 'cyan' | 'violet' | 'pink' | 'green' | 'amber' | 'red' | 'slate';

const TINT: Record<KpiTone, string> = {
  blue: 'var(--accent)',
  cyan: 'var(--accent2)',
  violet: 'var(--violet)',
  pink: 'var(--pink)',
  green: 'var(--good)',
  amber: 'var(--warn)',
  red: 'var(--bad)',
  slate: 'var(--muted)',
};

export function KpiCard({
  label, value, format, loading, hint, suffix, tone = 'blue', sub, icon,
}: {
  label: string;
  value: number | null;
  format: (n: number | null) => string;
  loading?: boolean;
  hint?: string;
  suffix?: string;
  tone?: KpiTone;
  sub?: string;
  icon?: React.ReactNode;
}) {
  const animated = useCountUp(value);

  return (
    <div
      className="aura tint-glow lift relative overflow-hidden rounded-xl border border-line card-3d animate-fade-up p-3.5"
      style={{ ['--tint' as string]: TINT[tone] }}
    >
      {/* Icon and the info affordance share the top line; the label gets its
          own row so long names wrap instead of being clipped. */}
      <div className="flex items-start justify-between gap-2">
        {icon ? (
          <span
            aria-hidden
            className="chip-3d flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white"
          >
            {icon}
          </span>
        ) : <span />}
        {hint ? <InfoDot text={hint} /> : null}
      </div>

      <p className="mt-2.5 text-[10px] font-semibold uppercase leading-snug tracking-wider text-muted">{label}</p>

      {loading ? (
        <Skeleton className="mt-2 h-7 w-24" />
      ) : (
        <p
          className={cn('tabular mt-1.5 text-2xl font-extrabold leading-none tracking-tight')}
          style={{ color: value === null ? undefined : `rgb(${TINT[tone]})` }}
        >
          {value === null ? <span className="text-muted">—</span> : format(animated)}
          {suffix && value !== null ? <span className="ml-0.5 text-sm font-semibold text-muted">{suffix}</span> : null}
        </p>
      )}

      {sub ? <p className="mt-1.5 truncate text-[10px] text-muted">{sub}</p> : null}
    </div>
  );
}
