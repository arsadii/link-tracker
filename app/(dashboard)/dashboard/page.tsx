import { verifySession } from "@/lib/dal";
import { db } from "@/lib/db";
import { links, clicks } from "@/lib/schema";
import { eq, sql, count, desc, and, gte } from "drizzle-orm";
import { CreateLinkForm } from "./components/CreateLinkForm";
import { CopyButton } from "./components/CopyButton";
import { EditLinkForm } from "./components/EditLinkForm";
import { DeleteLinkButton } from "./components/DeleteLinkButton";
import { Pagination } from "./components/Pagination";
import Link from "next/link";
import {
  fillMissingDays,
  getStartDate,
  parseDaysParam,
} from "@/lib/analytics";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; days?: string }>;
}) {
  const session = await verifySession();
  const params = await searchParams;
  const rawPage = parseInt(params.page ?? "1", 10);
  const page = Number.isNaN(rawPage) || rawPage < 1 ? 1 : rawPage;
  const days = parseDaysParam(params.days);
  const limit = 10;

  // Global time-series: clicks per day across all owned Links, isolated by links.userId = session.userId
  // Use single `now` reference so startDate and fill window are consistent
  const now = new Date();
  const startDate = getStartDate(days, now);
  const rawTimeSeries = await db
    .select({
      day: sql<string>`date_trunc('day', ${clicks.timestamp})::date`,
      clicks: sql<number>`count(*)`.mapWith(Number),
    })
    .from(clicks)
    .innerJoin(links, eq(clicks.linkId, links.id))
    .where(and(eq(links.userId, session.userId), gte(clicks.timestamp, startDate)))
    .groupBy(sql`date_trunc('day', ${clicks.timestamp})`)
    .orderBy(sql`date_trunc('day', ${clicks.timestamp})`);

  const timeSeries = fillMissingDays(rawTimeSeries, days, now);
  const totalWindowClicks = timeSeries.reduce((a, b) => a + b.clicks, 0);

  function buildDaysHref(nextDays: number) {
    const p = new URLSearchParams();
    // preserve all existing search params except days, then set new days
    for (const [k, v] of Object.entries(params as Record<string, string | undefined>)) {
      if (v !== undefined && v !== "" && k !== "days") {
        p.set(k, v);
      }
    }
    p.set("days", String(nextDays));
    return `?${p.toString()}`;
  }

  function buildDetailHref(slug: string) {
    const p = new URLSearchParams();
    if (params.days) p.set("days", String(params.days));
    const qs = p.toString();
    return `/dashboard/${encodeURIComponent(slug)}${qs ? `?${qs}` : ""}`;
  }

  // Isolation: count only owned links
  const totalResult = await db
    .select({ value: count() })
    .from(links)
    .where(eq(links.userId, session.userId));
  const total = totalResult[0]?.value ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const currentPage = Math.min(page, totalPages);
  const effectiveOffset = (currentPage - 1) * limit;

  // Fetch paginated list with totalClicks via LEFT JOIN + GROUP BY
  // Use drizzle sql for count aggregation
  const rows = total === 0
    ? []
    : await db
        .select({
          id: links.id,
          slug: links.slug,
          targetUrl: links.targetUrl,
          createdAt: links.createdAt,
          totalClicks: sql<number>`count(${clicks.id})`.mapWith(Number),
        })
        .from(links)
        .leftJoin(clicks, eq(clicks.linkId, links.id))
        .where(eq(links.userId, session.userId))
        .groupBy(links.id)
        .orderBy(desc(links.createdAt))
        .limit(limit)
        .offset(effectiveOffset);

  const hasLinks = rows.length > 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">Dashboard</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">Welcome, authenticated user {session.userId}</p>
      </div>

      <CreateLinkForm />

      {/* Global analytics chart – aggregated across all owned Links, isolated by session */}
      <section
        aria-label="Global analytics"
        className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4 sm:p-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Global Clicks</h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              Clicks per day across all links · last {days} days · {totalWindowClicks} total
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

        {(() => {
          const maxClicks = Math.max(...timeSeries.map((p) => p.clicks), 1);
          return (
            <>
              {/* Bar chart - simple flex bars */}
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

              {/* Table fallback for precise values + a11y */}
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
                        <td className="py-1 text-right font-medium text-zinc-900 dark:text-zinc-100" data-testid={`clicks-${point.date}`}>
                          {point.clicks}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {totalWindowClicks === 0 && (
                <p className="mt-4 text-center text-xs text-zinc-500">
                  No clicks yet — share your short links to start tracking.
                </p>
              )}
            </>
          );
        })()}
      </section>

      {total === 0 ? (
        <div className="rounded-lg border border-dashed border-zinc-300 dark:border-zinc-700 p-8 text-center">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            You haven&apos;t created any links yet. Create your first short link to start tracking clicks.
          </p>
          <p className="mt-2 text-xs text-zinc-500">
            Your links will appear here with slug, targetUrl, createdAt, and totalClicks.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
            <table className="min-w-full text-sm">
              <thead className="bg-zinc-50 dark:bg-zinc-900 text-left text-xs font-medium text-zinc-600 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-3">Slug</th>
                  <th className="px-4 py-3">Target URL</th>
                  <th className="px-4 py-3">Created At</th>
                  <th className="px-4 py-3">Total Clicks</th>
                  <th className="px-4 py-3">ShortUrl</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {rows.map((row) => (
                  <tr key={row.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-900">
                    <td className="px-4 py-3 font-mono text-xs font-medium text-zinc-900 dark:text-zinc-100">
                      <Link href={buildDetailHref(row.slug)} className="hover:underline">
                        /{row.slug}
                      </Link>
                      <a
                        href={`/${row.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ml-2 text-[10px] text-zinc-500 hover:text-zinc-700 dark:text-zinc-400"
                        title={`Open short URL /${row.slug}`}
                        aria-label={`Open short URL /${row.slug}`}
                      >
                        ↗
                      </a>
                    </td>
                    <td className="px-4 py-3 max-w-xs truncate text-xs text-zinc-600 dark:text-zinc-400" title={row.targetUrl}>
                      {row.targetUrl}
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-600 dark:text-zinc-400">
                      {new Date(row.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium">{row.totalClicks}</td>
                    <td className="px-4 py-3">
                      <CopyButton slug={row.slug} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <EditLinkForm linkId={row.id} initialTargetUrl={row.targetUrl} slug={row.slug} />
                        <DeleteLinkButton linkId={row.id} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between">
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              Page {currentPage} of {totalPages} · {total} link{total !== 1 ? "s" : ""}
            </p>
            <Pagination currentPage={currentPage} totalPages={totalPages} searchParams={params as Record<string, string | undefined>} />
          </div>
        </div>
      )}

      {total > 0 && !hasLinks && (
        <div className="rounded-lg border border-dashed p-8 text-center">
          <p className="text-sm">No links on this page.</p>
          <Link href="?page=1" className="text-xs underline">
            Go to first page
          </Link>
        </div>
      )}
    </div>
  );
}
