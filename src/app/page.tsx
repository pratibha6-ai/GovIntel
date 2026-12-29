import Link from 'next/link';
import {
  Activity, ArrowRight, BarChart3, Database, Map, ShieldCheck, Swords, Table2, Boxes, Landmark,
} from 'lucide-react';

/**
 * Landing page.
 *
 * Deliberately a static server component with zero data fetching: government
 * APIs can take 20-30s when degraded, and the first thing a visitor sees should
 * never depend on that. The dashboard itself lives at /overview.
 */
export const metadata = {
  title: 'GovIntel — Who is winning government contracts in your industry?',
};

const FEATURES = [
  { icon: Swords, tint: 'var(--violet)', title: 'Vendor competition', body: 'Rank every recipient, compare vendors head to head, and measure how concentrated the field really is with top-5, top-10 and HHI.' },
  { icon: Landmark, tint: 'var(--pink)', title: 'Agency intelligence', body: 'See which agencies actually buy your category, how much they spend, and which vendors they favour.' },
  { icon: Map, tint: 'var(--good)', title: 'Geographic analysis', body: 'Federal spend mapped across all 50 states, plus live integrations with seven state procurement portals.' },
  { icon: Boxes, tint: 'var(--warn)', title: 'NAICS explorer', body: 'Twenty business categories mapped to NAICS codes, live search against the official registry, and your own custom codes.' },
  { icon: Table2, tint: 'var(--accent)', title: 'Record-level detail', body: 'Every underlying award, searchable and sortable, each row linking back to its official government record. Export to CSV.' },
  { icon: ShieldCheck, tint: 'var(--accent2)', title: 'Honest by construction', body: 'Ten integrity rules enforced in code. Missing data reads "not reported" — never invented, never quietly filled in.' },
];

const STATS = [
  { value: '100%', label: 'Official government APIs' },
  { value: '51', label: 'Jurisdictions catalogued' },
  { value: '7', label: 'Live state integrations' },
  { value: '$0', label: 'Cost — no API key needed' },
];

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-bg text-fg">
      {/* ---------------------------------------------------------------- hero */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(1100px 520px at 18% -10%, rgb(var(--accent) / .22), transparent 70%), radial-gradient(900px 480px at 88% 8%, rgb(var(--violet) / .20), transparent 72%)',
          }}
        />
        <div className="relative mx-auto flex max-w-[1180px] flex-col items-center px-6 pb-20 pt-20 text-center sm:pt-28">
          <div className="mb-7 flex items-center gap-2.5 rounded-full border border-line bg-surface/70 px-4 py-1.5 text-xs text-muted backdrop-blur">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full rounded-full opacity-70" style={{ background: 'rgb(var(--good))' }} />
            </span>
            Live data from USAspending.gov — no signup, no API key
          </div>

          <h1 className="max-w-4xl text-balance text-4xl font-semibold leading-[1.08] tracking-tight sm:text-6xl">
            Who is winning{' '}
            <span className="grad-text">government contracts</span>{' '}
            in your industry?
          </h1>

          <p className="mt-6 max-w-2xl text-pretty text-base leading-relaxed text-muted sm:text-lg">
            GovIntel turns official federal and state procurement data into competition
            intelligence — vendor market share, agency spending, small-business set-asides
            and concentration metrics. Built entirely on public government APIs.
          </p>

          <div className="mt-10 flex flex-col items-center gap-3 sm:flex-row">
            <Link
              href="/overview"
              className="btn-3d group inline-flex h-12 items-center gap-2 rounded-xl px-7 text-sm font-semibold text-white shadow-e2"
              style={{ background: 'linear-gradient(135deg, rgb(var(--accent)), rgb(var(--violet)))' }}
            >
              Get Started
              <ArrowRight size={17} className="transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link
              href="/sources"
              className="inline-flex h-12 items-center gap-2 rounded-xl border border-line bg-surface2 px-6 text-sm font-medium text-fg transition-colors hover:border-accent/50 hover:text-accent"
            >
              <Database size={16} />
              See the data sources
            </Link>
          </div>

          <dl className="mt-16 grid w-full max-w-3xl grid-cols-2 gap-3 sm:grid-cols-4">
            {STATS.map((s) => (
              <div key={s.label} className="card-3d rounded-xl p-4">
                <dt className="text-2xl font-semibold tabular grad-text">{s.value}</dt>
                <dd className="mt-1 text-[11px] leading-snug text-muted">{s.label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ------------------------------------------------------------ features */}
      <section className="mx-auto max-w-[1180px] px-6 pb-20">
        <h2 className="mb-2 text-center text-2xl font-semibold tracking-tight sm:text-3xl">
          Everything you need to size up a market
        </h2>
        <p className="mx-auto mb-12 max-w-xl text-center text-sm text-muted">
          Nine analysis surfaces, all driven by the same filter set: business category,
          NAICS codes, fiscal years and jurisdiction.
        </p>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <article
              key={f.title}
              className="card-3d lift aura relative rounded-2xl p-6"
              style={{ ['--tint' as string]: f.tint }}
            >
              <span
                className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl"
                style={{ background: 'rgb(var(--tint) / .16)', color: 'rgb(var(--tint))' }}
              >
                <f.icon size={19} />
              </span>
              <h3 className="mb-2 text-sm font-semibold">{f.title}</h3>
              <p className="text-[13px] leading-relaxed text-muted">{f.body}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------------------ integrity */}
      <section className="border-y border-line bg-surface/40">
        <div className="mx-auto grid max-w-[1180px] items-center gap-10 px-6 py-16 lg:grid-cols-2">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Numbers you can take to a bid meeting
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-muted">
              Procurement analytics are easy to get subtly wrong. Contract ceilings get
              summed as if they were spending, federal and state figures get added together
              though they measure different things, and market share gets quoted without
              saying what it is a share of. GovIntel refuses to do any of that.
            </p>
            <Link
              href="/settings"
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline"
            >
              Read all ten integrity rules
              <ArrowRight size={14} />
            </Link>
          </div>

          <ul className="space-y-2.5">
            {[
              'Every figure traces back to an official government API',
              'Missing data reads “not reported” — never invented',
              'Federal and state series are never summed together',
              'Award ceiling is never confused with money spent',
              'Market share always states what it is relative to',
            ].map((rule) => (
              <li key={rule} className="flex items-start gap-3 rounded-xl border border-line bg-surface px-4 py-3 text-[13px]">
                <ShieldCheck size={15} className="mt-0.5 shrink-0" style={{ color: 'rgb(var(--good))' }} />
                <span className="text-muted">{rule}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ----------------------------------------------------------------- cta */}
      <section className="mx-auto max-w-[1180px] px-6 py-20 text-center">
        <BarChart3 size={30} className="mx-auto mb-5" style={{ color: 'rgb(var(--accent))' }} />
        <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Start exploring the data
        </h2>
        <p className="mx-auto mt-3 max-w-lg text-sm text-muted">
          No account, no API key, no configuration. Pick a business category and the
          dashboard builds itself from live government records.
        </p>
        <Link
          href="/overview"
          className="btn-3d group mt-8 inline-flex h-12 items-center gap-2 rounded-xl px-7 text-sm font-semibold text-white shadow-e2"
          style={{ background: 'linear-gradient(135deg, rgb(var(--accent)), rgb(var(--violet)))' }}
        >
          Get Started
          <ArrowRight size={17} className="transition-transform group-hover:translate-x-0.5" />
        </Link>
      </section>

      {/* -------------------------------------------------------------- footer */}
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-[1180px] flex-col items-center justify-between gap-4 px-6 py-8 text-xs text-muted sm:flex-row">
          <span className="inline-flex items-center gap-2">
            <Activity size={15} style={{ color: 'rgb(var(--accent))' }} />
            <strong className="font-semibold text-fg">GovIntel</strong> · Procurement Intelligence
          </span>
          <span>
            Data: USAspending.gov and state open-data portals. Verify against the primary
            source before relying on a figure.
          </span>
        </div>
      </footer>
    </main>
  );
}
