const USD = (max = 1) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: max, minimumFractionDigits: 0 });

/** Compact money, e.g. $1.24B. Government values span 1e3..1e12 so we scale explicitly. */
export function money(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return '—';
  const neg = n < 0;
  const a = Math.abs(n);
  let out: string;
  if (a >= 1e12) out = `$${(a / 1e12).toFixed(2)}T`;
  else if (a >= 1e9) out = `$${(a / 1e9).toFixed(2)}B`;
  else if (a >= 1e6) out = `$${(a / 1e6).toFixed(2)}M`;
  else if (a >= 1e3) out = `$${(a / 1e3).toFixed(1)}K`;
  else out = USD(0).format(a);
  return neg ? `-${out}` : out;
}

export function moneyFull(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return '—';
  return USD(0).format(n);
}

export function num(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return '—';
  return new Intl.NumberFormat('en-US').format(n);
}

export function pct(n: number | null | undefined, digits = 1): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return '—';
  return `${(n * 100).toFixed(digits)}%`;
}

/** USAspending returns ISO dates; render them stably in UTC so SSR and client agree. */
export function shortDate(d: string | null | undefined): string {
  if (!d) return '—';
  const t = Date.parse(d.length <= 10 ? `${d}T00:00:00Z` : d);
  if (Number.isNaN(t)) return '—';
  return new Date(t).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: '2-digit', timeZone: 'UTC' });
}

export function dateTime(d: string | number | null | undefined): string {
  if (d === null || d === undefined) return '—';
  const t = typeof d === 'number' ? d : Date.parse(d);
  if (Number.isNaN(t)) return '—';
  return new Date(t).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }) + ' UTC';
}

export function truncate(s: string | null | undefined, n = 80): string {
  if (!s) return '—';
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
}

/** Title-case loud government strings ("DELIVERY ORDER" -> "Delivery Order") without mangling acronyms. */
export function humanize(s: string | null | undefined): string {
  if (!s) return '—';
  if (s !== s.toUpperCase()) return s;
  return s
    .toLowerCase()
    .split(/\s+/)
    .map((w) => (w.length <= 2 && w !== 'of' && w !== 'to' ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ');
}
