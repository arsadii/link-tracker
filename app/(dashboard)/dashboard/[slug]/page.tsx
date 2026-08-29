import { verifySession } from "@/lib/dal";
import { db } from "@/lib/db";
import { links, clicks } from "@/lib/schema";
import { eq, sql, count, and, gte } from "drizzle-orm";
import { notFound } from "next/navigation";
import Link from "next/link";
import {
  fillMissingDays,
  getStartDate,
  parseDaysParam,
} from "@/lib/analytics";

export default async function DashboardLinkDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ days?: string }>;
}) {
  const session = await verifySession();
  const { slug } = await params;
  const sp = await searchParams;
  const days = parseDaysParam(sp.days);
  const now = new Date();
  const startDate = getStartDate(days, now);

  const linkRows = await db
    .select()
    .from(links)
    .where(
      and(sql`lower(${links.slug}) = lower(${slug})`, eq(links.userId, session.userId)),
    )
    .limit(1);

  const link = linkRows[0] as typeof links.$inferSelect | undefined;
  if (!link) {
    notFound();
  }

  // Typescript: after notFound, link is still possibly undefined, but notFound throws
  const safeLink = link as typeof links.$inferSelect;

  const totalRows = await db
    .select({ value: count() })
    .from(clicks)
    .where(eq(clicks.linkId, safeLink.id));

  const totalClicks = totalRows[0]?.value ?? 0;

  const rawTimeSeries = await db
    .select({
      day: sql<string>`date_trunc('day', ${clicks.timestamp})::date`,
      clicks: sql<number>`count(*)`.mapWith(Number),
    })
    .from(clicks)
    .where(and(eq(clicks.linkId, safeLink.id), gte(clicks.timestamp, startDate)))
    .groupBy(sql`date_trunc('day', ${clicks.timestamp})`)
    .orderBy(sql`date_trunc('day', ${clicks.timestamp})`);

  const timeSeries = fillMissingDays(rawTimeSeries, days, now);
  const totalWindowClicks = timeSeries.reduce((a, b) => a + b.clicks, 0);

  function buildDaysHref(nextDays: number) {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(sp as Record<string, string | undefined>)) {
      if (v !== undefined && v !== "" && k !== "days") {
        p.set(k, v);
      }
    }
    p.set("days", String(nextDays));
    return `?${p.toString()}`;
  }

  const backHref = (() => {
    const p = new URLSearchParams();
    if (sp.days) p.set("days", sp.days);
    const qs = p.toString();
    return qs ? `/dashboard?${qs}` : "/dashboard";
  })();

  const maxClicks = Math.max(...timeSeries.map((p) => p.clicks), 1);

  return (
    <div className="space-y-6">
      <Link
        href={backHref}
        className="inline-flex items-center text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:underline"
      >
        ← Back to dashboard
      </Link>

      <div>
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">/{safeLink.slug}</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400 break-all">{safeLink.targetUrl}</p>
        <p className="text-xs text-zinc-500">
          Created {new Date(safeLink.createdAt).toLocaleDateString()}
        </p>
        <p className="mt-2 text-sm font-medium text-zinc-900 dark:text-zinc-100">
          Total Clicks: {totalClicks}
        </p>
      </div>

      <section
        aria-label="Per-link analytics"
        className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4 sm:p-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Clicks per day</h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              Clicks per day for this link · last {days} days · {totalWindowClicks} total
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-md border border-zinc-200 dark:border-zinc-800 p-1 self-start sm:self-auto">
            <Link
              href={buildDaysHref(7)}
              aria-current={days === 7 ? "true" : undefined}
              className={`rounded px-3 py-1 text-xs font-medium ${
                days === 7
                  ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                  : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              }`}
            >
              7d
            </Link>
            <Link
              href={buildDaysHref(30)}
              aria-current={days === 30 ? "true" : undefined}
              className={`rounded px-3 py-1 text-xs font-medium ${
                days === 30
                  ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                  : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              }`}
            >
              30d
            </Link>
          </div>
        </div>

        <div
          className="flex items-end gap-[2px] sm:gap-1 h-32 sm:h-36 border-b border-zinc-200 dark:border-zinc-800 pb-2"
          aria-label={`Clicks per day chart for last ${days} days`}
        >
          {timeSeries.map((point) => {
            const heightPct = point.clicks === 0 ? 2 : Math.max(4, (point.clicks / maxClicks) * 100);
            return (
              <div key={point.date} className="flex-1 flex flex-col items-center gap-1 min-w-0">
                <div
                  className="w-full rounded-t bg-zinc-900 dark:bg-zinc-100 hover:bg-zinc-700 dark:hover:bg-zinc-300 transition-colors"
                  style={{ height: `${heightPct}%`, minHeight: point.clicks === 0 ? "2px" : "4px" }}
                  title={`${point.date}: ${point.clicks} clicks`}
                  aria-label={`${point.date}: ${point.clicks} clicks`}
                  data-testid={`bar-${point.date}`}
                />
                <span className="hidden sm:block text-[9px] text-zinc-500 truncate w-full text-center">
                  {point.date.slice(5)}
                </span>
              </div>
            );
          })}
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-xs">
            <thead className="text-zinc-500">
              <tr>
                <th className="text-left font-medium py-1 pr-4">Date</th>
                <th className="text-right font-medium py-1">Clicks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {timeSeries.map((point) => (
                <tr key={point.date} className="hover:bg-zinc-50 dark:hover:bg-zinc-900">
                  <td className="py-1 pr-4 font-mono text-zinc-700 dark:text-zinc-300">{point.date}</td>
                  <td
                    className="py-1 text-right font-medium text-zinc-900 dark:text-zinc-100"
                    data-testid={`clicks-${point.date}`}
                  >
                    {point.clicks}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {totalWindowClicks === 0 && (
          <p className="mt-4 text-center text-xs text-zinc-500">
            No clicks yet for this link — share it to start tracking.
          </p>
        )}
      </section>
    </div>
  );
}
