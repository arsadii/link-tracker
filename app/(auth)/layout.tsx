export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto max-w-5xl px-4 lg:px-6 h-14 flex items-center">
          <span className="text-sm font-semibold tracking-tight text-foreground">Affiliate Tracker</span>
          <span className="ml-2 size-2 rounded-full bg-accent" aria-hidden />
          <span className="ml-2 text-xs text-muted">Cobalt</span>
        </div>
      </header>
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-[var(--radius-card)] border border-border bg-surface p-8 shadow-sm">
          {children}
        </div>
      </div>
    </div>
  );
}
