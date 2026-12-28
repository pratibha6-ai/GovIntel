/**
 * Market-concentration math.
 *
 * IMPORTANT: every figure here is computed over the *filtered slice* the user
 * selected (NAICS codes, fiscal years, agencies, geography) and over the top-N
 * recipients the upstream API returned - not the entire federal market. The UI
 * must surface `basis` wherever these numbers appear.
 */
export interface ConcentrationInput {
  top: { name: string; amount: number }[];
  total: number;
  partial: boolean;
}

export interface Concentration {
  top1Share: number | null;
  top5Share: number | null;
  top10Share: number | null;
  hhi: number | null;
  hhiLabel: 'Unconcentrated' | 'Moderately concentrated' | 'Highly concentrated' | null;
  vendorsAnalyzed: number;
  basis: string;
}

export function safeDiv(a: number, b: number): number | null {
  if (!Number.isFinite(a) || !Number.isFinite(b) || b === 0) return null;
  return a / b;
}

function shareOfFirst(top: { amount: number }[], n: number, total: number): number | null {
  if (!top.length || total <= 0) return null;
  const sum = top.slice(0, n).reduce((s, r) => s + (Number.isFinite(r.amount) ? r.amount : 0), 0);
  return Math.min(sum / total, 1);
}

export function concentration({ top, total, partial }: ConcentrationInput): Concentration {
  const clean = top.filter((r) => Number.isFinite(r.amount) && r.amount > 0);
  const top1 = shareOfFirst(clean, 1, total);
  const top5 = shareOfFirst(clean, 5, total);
  const top10 = shareOfFirst(clean, 10, total);

  // HHI needs a near-complete universe. With a truncated top-N it is a *lower
  // bound*: unfetched vendors only add (small) positive terms.
  let hhi: number | null = null;
  if (clean.length >= 5 && total > 0) {
    hhi = Math.round(
      clean.reduce((s, r) => {
        const share = r.amount / total;
        return s + share * share * 10000;
      }, 0),
    );
  }

  let hhiLabel: Concentration['hhiLabel'] = null;
  if (hhi !== null) hhiLabel = hhi < 1500 ? 'Unconcentrated' : hhi < 2500 ? 'Moderately concentrated' : 'Highly concentrated';

  return {
    top1Share: top1,
    top5Share: top5,
    top10Share: top10,
    hhi,
    hhiLabel,
    vendorsAnalyzed: clean.length,
    basis: partial
      ? `Computed over the top ${clean.length} recipients by obligation in the selected slice. More recipients exist upstream, so HHI is a lower bound and shares are indicative.`
      : `Computed over all ${clean.length} recipients returned for the selected slice.`,
  };
}

/** Normalises loud/punctuated vendor spellings so "ACME, INC." and "Acme Inc" collapse. */
export function normalizeVendor(name: string): string {
  return name
    .toUpperCase()
    .replace(/[.,]/g, ' ')
    .replace(/\b(INCORPORATED|INC|LLC|L L C|LTD|LIMITED|CORPORATION|CORP|COMPANY|CO|LP|LLP|PLLC|PC|THE)\b/g, ' ')
    .replace(/[^A-Z0-9& ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
