import { verifySession } from "@/lib/dal";
import { logout } from "@/lib/auth";
import { db } from "@/lib/db";
import { users } from "@/lib/schema";
import { eq } from "drizzle-orm";
import Link from "next/link";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await verifySession();
  let displayName: string | null = null;
  let displayEmail: string | null = null;
  try {
    const rows = await db.select().from(users).where(eq(users.id, session.userId)).limit(1);
    const u = rows[0];
    if (u) {
      displayName = u.name;
      displayEmail = u.email;
    }
  } catch {
    // fallback to id
  }
  const initial = (displayName?.[0] ?? displayEmail?.[0] ?? session.userId[0] ?? "A").toUpperCase();
  const label = displayName ?? displayEmail ?? `${session.userId.slice(0, 8)}…`;

  return (
    <div className="min-h-screen bg-background flex">
      {/* Side rail — desktop */}
      <aside className="hidden lg:flex w-[240px] shrink-0 flex-col border-r border-border bg-surface sticky top-0 h-screen">
        <div className="h-[64px] flex items-center px-5 border-b border-border">
          <span className="text-sm font-semibold tracking-tight text-foreground">Affiliate Tracker</span>
          <span className="ml-2 size-2 rounded-full bg-accent" aria-hidden />
        </div>
        <nav className="p-3 space-y-1 flex-1">
          <Link
            href="/dashboard"
            className="flex items-center gap-2 rounded-[var(--radius-control)] px-3 py-2 text-sm font-medium bg-accent-soft text-accent"
          >
            <span className="size-1.5 rounded-full bg-accent" aria-hidden />
            Dashboard
          </Link>
          <p className="px-3 pt-4 text-[11px] font-medium tracking-widest uppercase text-muted">Workspace</p>
          <p className="px-3 text-xs text-muted leading-4">Manage short links and click analytics.</p>
        </nav>
        <div className="p-3 border-t border-border">
          <div className="flex items-center gap-3 rounded-[var(--radius-control)] border border-border bg-background p-3">
            <div className="size-8 rounded-full bg-accent-soft text-accent flex items-center justify-center text-xs font-semibold shrink-0">
              {initial}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-foreground truncate overflow-wrap-anywhere">{label}</p>
              {displayEmail && displayName ? (
                <p className="text-[11px] text-muted truncate overflow-wrap-anywhere">{displayEmail}</p>
              ) : null}
            </div>
          </div>
          <form action={logout} className="mt-3">
            <button
              type="submit"
              className="w-full rounded-[var(--radius-control)] border border-border bg-surface px-3 py-2 text-xs font-medium text-foreground hover:bg-background"
            >
              Logout
            </button>
          </form>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile pill header */}
        <div className="lg:hidden px-4 pt-4">
          <header className="flex items-center justify-between rounded-full border border-border bg-surface px-4 h-12 shadow-sm">
            <span className="text-sm font-semibold tracking-tight text-foreground">Affiliate Tracker</span>
            <div className="flex items-center gap-2">
              <Link
                href="/dashboard"
                className="rounded-full bg-accent-soft text-accent px-3 py-1 text-xs font-medium"
              >
                Dashboard
              </Link>
              <div className="size-7 rounded-full bg-accent-soft text-accent flex items-center justify-center text-xs font-semibold">
                {initial}
              </div>
              <form action={logout}>
                <button
                  type="submit"
                  className="rounded-full border border-border px-3 py-1 text-xs font-medium text-foreground hover:bg-background"
                >
                  Logout
                </button>
              </form>
            </div>
          </header>
        </div>

        <main className="mx-auto w-full max-w-5xl px-4 lg:px-6 py-6 lg:py-8 flex-1 min-w-0">{children}</main>
      </div>
    </div>
  );
}
