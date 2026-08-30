import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* N1b nav */}
      <header className="border-b border-border bg-surface">
        <div className="mx-auto max-w-5xl px-4 lg:px-6 h-14 flex items-center justify-between gap-3">
          <span className="text-sm font-semibold tracking-tight text-foreground">Affiliate Tracker</span>
          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="rounded-full px-4 py-2 text-xs font-medium text-foreground hover:bg-accent-soft hover:text-accent"
            >
              Login
            </Link>
            <Link
              href="/signup"
              className="rounded-full bg-accent text-on-accent px-4 py-2 text-xs font-medium hover:bg-accent-hover shadow-sm"
            >
              Create link
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col">
        {/* Hero */}
        <section className="mx-auto w-full max-w-5xl px-4 lg:px-6 py-16 lg:py-24">
          <div className="max-w-2xl space-y-5">
            <p className="inline-flex items-center rounded-full border border-border bg-surface px-3 py-1 text-[11px] font-medium tracking-widest uppercase text-muted">
              Link tracker useful for affiliate marketing
            </p>
            <h1 className="text-balance text-3xl lg:text-4xl font-semibold tracking-tight text-foreground leading-tight">
              Branded short links. Honest click counts.
            </h1>
            <p className="text-sm lg:text-base leading-6 text-muted max-w-xl">
              Create <span className="font-mono text-foreground">/{`{slug}`}</span> for any <span className="font-mono text-foreground">https:</span> target. Every visit counts as a
              Click <span className="font-mono text-xs text-muted">{`{ linkId, slug, timestamp }`}</span> — 3–32 chars, immutable Slug, private-IP blocked, isolated per User.
            </p>
            <p className="text-xs font-mono text-muted">
              ShortUrl <span className="text-foreground">https://&lt;origin&gt;/{`{slug}`}</span>
            </p>
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Link
                href="/signup"
                className="inline-flex items-center justify-center rounded-full bg-accent text-on-accent px-5 h-11 text-sm font-medium hover:bg-accent-hover shadow-sm"
              >
                Create your first link →
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center justify-center rounded-full border border-border bg-surface px-5 h-11 text-sm font-medium text-foreground hover:bg-background"
              >
                View dashboard
              </Link>
            </div>
          </div>
        </section>

        {/* 3 honest features */}
        <section className="mx-auto w-full max-w-5xl px-4 lg:px-6 pb-16">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-[var(--radius-card)] border border-border bg-surface p-5 shadow-sm">
              <h3 className="text-sm font-semibold tracking-tight text-foreground">Immutable Slug</h3>
              <p className="mt-1 text-xs text-muted">
                <span className="font-mono text-foreground">^[a-z0-9]([a-z0-9-]{`{1,30}`}[a-z0-9])?$</span> · 3–32 chars, lowercase stored, reserved blocked.
              </p>
              <p className="mt-2 text-[11px] text-muted">Reserved: admin, api, _next, login, signup, dashboard…</p>
            </div>
            <div className="rounded-[var(--radius-card)] border border-border bg-surface p-5 shadow-sm">
              <h3 className="text-sm font-semibold tracking-tight text-foreground">https-only + safe</h3>
              <p className="mt-1 text-xs text-muted">
                <span className="font-mono text-foreground">new URL()</span> validated, <span className="font-mono text-foreground">https:</span> only, private IP ranges blocked.
              </p>
              <p className="mt-2 text-[11px] text-muted">Open redirect & SSRF prevented per lib/url.</p>
            </div>
            <div className="rounded-[var(--radius-card)] border border-border bg-surface p-5 shadow-sm">
              <h3 className="text-sm font-semibold tracking-tight text-foreground">Click analytics 7d / 30d</h3>
              <p className="mt-1 text-xs text-muted">
                Global + per-link <span className="font-mono text-foreground">fillMissingDays</span> time-series, isolated by <span className="font-mono text-foreground">userId</span>.
              </p>
              <p className="mt-2 text-[11px] text-muted">Total Clicks + per-day bars, no invented metrics.</p>
            </div>
          </div>
        </section>

        {/* CTA band */}
        <section className="mx-auto w-full max-w-5xl px-4 lg:px-6 pb-16">
          <div className="rounded-[var(--radius-card)] border border-accent/20 bg-accent-soft p-6 text-center">
            <h2 className="text-base font-semibold tracking-tight text-foreground">Ready to shorten?</h2>
            <p className="mt-1 text-sm text-muted">Claim a branded slug and start tracking in one click.</p>
            <Link
              href="/signup"
              className="mt-4 inline-flex items-center justify-center rounded-full bg-accent text-on-accent px-5 h-10 text-sm font-medium hover:bg-accent-hover shadow-sm"
            >
              Create your first link
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-surface">
        <div className="mx-auto max-w-5xl px-4 lg:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted">
          <span>© Affiliate Tracker · Short links for affiliates</span>
          <span className="font-mono">
            /{`{slug}`} → https://&lt;origin&gt;/{`{slug}`} · https-only
          </span>
        </div>
      </footer>
    </div>
  );
}
