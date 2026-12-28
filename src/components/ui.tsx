'use client';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/* ---------------------------------- Card --------------------------------- */
export function Panel({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('rounded-xl border border-line bg-surface shadow-panel', className)} {...props}>
      {children}
    </div>
  );
}

export function PanelHeader({ title, subtitle, right, info }: { title: string; subtitle?: string; right?: React.ReactNode; info?: string }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-3">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <h2 className="truncate text-[13px] font-semibold tracking-wide text-fg">{title}</h2>
          {info ? <InfoDot text={info} /> : null}
        </div>
        {subtitle ? <p className="mt-0.5 text-xs text-muted">{subtitle}</p> : null}
      </div>
      {right ? <div className="shrink-0">{right}</div> : null}
    </div>
  );
}

export function InfoDot({ text }: { text: string }) {
  return (
    <span className="group relative inline-flex">
      <span className="flex h-4 w-4 cursor-help items-center justify-center rounded-full border border-line text-[9px] font-bold text-muted">i</span>
      <span className="pointer-events-none absolute left-1/2 top-5 z-50 w-64 -translate-x-1/2 rounded-lg border border-line bg-surface2 p-2.5 text-[11px] font-normal leading-relaxed text-fg opacity-0 shadow-panel transition-opacity group-hover:opacity-100">
        {text}
      </span>
    </span>
  );
}

/* --------------------------------- Button -------------------------------- */
const buttonVariants = cva(
  'inline-flex items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60',
  {
    variants: {
      variant: {
        primary: 'bg-accent text-[rgb(7,12,24)] hover:bg-accent/85 font-semibold',
        outline: 'border border-line bg-surface text-fg hover:bg-surface2 hover:border-accent/40',
        ghost: 'text-muted hover:bg-surface2 hover:text-fg',
        danger: 'border border-bad/40 bg-bad/10 text-bad hover:bg-bad/20',
      },
      size: { sm: 'h-7 px-2.5', md: 'h-8 px-3', lg: 'h-9 px-4 text-sm' },
    },
    defaultVariants: { variant: 'outline', size: 'md' },
  },
);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {}
export function Button({ className, variant, size, ...props }: ButtonProps) {
  return <button className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

/* --------------------------------- Badge --------------------------------- */
export function Badge({ children, tone = 'default', className }: { children: React.ReactNode; tone?: 'default' | 'accent' | 'good' | 'warn' | 'bad'; className?: string }) {
  const tones = {
    default: 'border-line bg-surface2 text-muted',
    accent: 'border-accent/30 bg-accent/10 text-accent',
    good: 'border-good/30 bg-good/10 text-good',
    warn: 'border-warn/30 bg-warn/10 text-warn',
    bad: 'border-bad/30 bg-bad/10 text-bad',
  } as const;
  return <span className={cn('inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-medium', tones[tone], className)}>{children}</span>;
}

/* --------------------------------- Inputs -------------------------------- */
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...props }, ref) {
  return (
    <input
      ref={ref}
      className={cn('h-8 w-full rounded-lg border border-line bg-surface2 px-2.5 text-xs text-fg placeholder:text-muted/70 focus:border-accent/60 focus:outline-none focus:ring-1 focus:ring-accent/40', className)}
      {...props}
    />
  );
});

export function Select({ className, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn('h-8 w-full cursor-pointer rounded-lg border border-line bg-surface2 px-2 text-xs text-fg focus:border-accent/60 focus:outline-none focus:ring-1 focus:ring-accent/40', className)}
      {...props}
    >
      {children}
    </select>
  );
}

export function Label({ children, className }: { children: React.ReactNode; className?: string }) {
  return <label className={cn('mb-1 block text-[10px] font-semibold uppercase tracking-wider text-muted', className)}>{children}</label>;
}

/* -------------------------------- Feedback ------------------------------- */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('relative overflow-hidden rounded-md bg-surface2', className)}>
    <div className="absolute inset-0 -translate-x-full animate-[shimmer_1.6s_infinite] bg-gradient-to-r from-transparent via-white/5 to-transparent" />
  </div>;
}

export function EmptyState({ title, hint, icon }: { title: string; hint?: string; icon?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
      {icon ? <div className="text-muted/60">{icon}</div> : null}
      <p className="text-sm font-medium text-fg">{title}</p>
      {hint ? <p className="max-w-md text-xs leading-relaxed text-muted">{hint}</p> : null}
    </div>
  );
}

export function ErrorPanel({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="m-4 rounded-lg border border-bad/30 bg-bad/5 p-4">
      <p className="text-xs font-semibold text-bad">Data could not be retrieved</p>
      <p className="mt-1 text-xs leading-relaxed text-muted">{message}</p>
      {onRetry ? <Button className="mt-3" size="sm" onClick={onRetry}>Try again</Button> : null}
    </div>
  );
}

/** Methodology / provenance footnote rendered under every analytic panel. */
export function SourceNote({ notes, source, retrievedAt, fromCache }: { notes?: string[]; source?: string; retrievedAt?: number; fromCache?: boolean }) {
  if (!notes?.length && !source) return null;
  return (
    <div className="border-t border-line px-4 py-2.5">
      {source ? (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-muted">
          <span className="font-semibold uppercase tracking-wider">Source</span>
          <span>{source}</span>
          {retrievedAt ? <span className="text-muted/70">· retrieved {new Date(retrievedAt).toLocaleTimeString('en-US', { hour12: false })}</span> : null}
          {fromCache ? <Badge>cached</Badge> : null}
        </p>
      ) : null}
      {notes?.length ? (
        <ul className="mt-1.5 space-y-1">
          {notes.map((n, i) => (
            <li key={i} className="flex gap-1.5 text-[10px] leading-relaxed text-muted/90">
              <span className="text-accent/60">▸</span>
              <span>{n}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function Chip({ children, onRemove }: { children: React.ReactNode; onRemove?: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-line bg-surface2 px-2 py-1 text-[11px] text-fg">
      {children}
      {onRemove ? (
        <button onClick={onRemove} className="ml-0.5 text-muted transition-colors hover:text-bad" aria-label="Remove filter">×</button>
      ) : null}
    </span>
  );
}
