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
    <div className={cn('card-3d rounded-xl border border-line', className)} {...props}>
      {children}
    </div>
  );
}

export function PanelHeader({ title, subtitle, right, info }: { title: string; subtitle?: string; right?: React.ReactNode; info?: string }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-3">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span aria-hidden className="h-3.5 w-1 shrink-0 rounded-full bg-grad-accent" />
          <h2 className="truncate text-[13px] font-semibold tracking-wide text-fg">{title}</h2>
          {info ? <InfoDot text={info} /> : null}
        </div>
        {subtitle ? <p className="mt-0.5 pl-3 text-xs text-muted">{subtitle}</p> : null}
      </div>
      {right ? <div className="shrink-0">{right}</div> : null}
    </div>
  );
}

export function InfoDot({ text }: { text: string }) {
  return (
    <span className="group relative inline-flex">
      <span
        tabIndex={0}
        role="button"
        aria-label={text}
        className="flex h-[18px] w-[18px] cursor-help items-center justify-center rounded-full border border-line2 bg-surface2 text-[10px] font-bold text-muted transition-colors hover:border-accent/60 hover:text-accent focus:border-accent"
      >
        i
      </span>
      <span className="pointer-events-none absolute left-1/2 top-6 z-50 w-64 -translate-x-1/2 rounded-xl border border-line bg-surface2 p-3 text-[11px] font-normal leading-relaxed text-fg opacity-0 shadow-e3 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
        {text}
      </span>
    </span>
  );
}

/* --------------------------------- Button -------------------------------- */
const buttonVariants = cva(
  'inline-flex select-none items-center justify-center gap-1.5 rounded-lg text-xs font-medium disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        primary: 'btn-3d bg-grad-accent font-semibold text-white border border-accent/40 hover:brightness-110',
        outline: 'btn-3d border border-line bg-surface2 text-fg hover:border-accent/50 hover:text-accent',
        ghost: 'text-muted transition-colors hover:bg-surface2 hover:text-fg',
        danger: 'btn-3d border border-bad/40 bg-bad/10 text-bad hover:bg-bad/20',
      },
      // Minimum 32px tall so controls stay comfortable on touch screens.
      size: { sm: 'h-8 px-3', md: 'h-9 px-3.5', lg: 'h-10 px-5 text-sm' },
    },
    defaultVariants: { variant: 'outline', size: 'md' },
  },
);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {}
export function Button({ className, variant, size, ...props }: ButtonProps) {
  // Default to type="button": an untyped <button> inside a form submits it.
  return <button type="button" className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

/* --------------------------------- Badge --------------------------------- */
export function Badge({ children, tone = 'default', className }: { children: React.ReactNode; tone?: 'default' | 'accent' | 'good' | 'warn' | 'bad' | 'violet' | 'pink'; className?: string }) {
  const tones = {
    default: 'border-line2 bg-surface3 text-muted',
    accent: 'border-accent/40 bg-accent/15 text-accent',
    good: 'border-good/40 bg-good/15 text-good',
    warn: 'border-warn/40 bg-warn/15 text-warn',
    bad: 'border-bad/40 bg-bad/15 text-bad',
    violet: 'border-violet/40 bg-violet/15 text-violet',
    pink: 'border-pink/40 bg-pink/15 text-pink',
  } as const;
  return <span className={cn('inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold', tones[tone], className)}>{children}</span>;
}

/* --------------------------------- Inputs -------------------------------- */
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...props }, ref) {
  return (
    <input
      ref={ref}
      className={cn('h-9 w-full rounded-lg border border-line bg-surface2 px-3 text-xs text-fg shadow-[inset_0_1px_2px_rgb(2_4_14/.12)] transition-colors placeholder:text-muted/70 focus:border-accent/60 focus:outline-none focus:ring-2 focus:ring-accent/30', className)}
      {...props}
    />
  );
});

export function Select({ className, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn('h-9 w-full cursor-pointer rounded-lg border border-line bg-surface2 px-2.5 text-xs text-fg shadow-[inset_0_1px_2px_rgb(2_4_14/.12)] transition-colors focus:border-accent/60 focus:outline-none focus:ring-2 focus:ring-accent/30', className)}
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
    <div className="absolute inset-0 -translate-x-full animate-[shimmer_1.6s_infinite] bg-gradient-to-r from-transparent via-accent/15 to-transparent" />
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
    <div className="m-4 rounded-xl border border-bad/40 bg-bad/10 p-4 shadow-e1">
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
    <span className="inline-flex items-center gap-1 rounded-lg border border-line2 bg-surface2 px-2.5 py-1 text-[11px] text-fg shadow-e1">
      {children}
      {onRemove ? (
        <button type="button"
          onClick={onRemove}
          className="ml-0.5 flex h-4 w-4 items-center justify-center rounded text-muted transition-colors hover:bg-bad/15 hover:text-bad"
          aria-label="Remove filter"
        >
          ×
        </button>
      ) : null}
    </span>
  );
}
