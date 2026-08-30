import { verifySession } from "@/lib/dal";
import { db } from "@/lib/db";
import { links, clicks } from "@/lib/schema";
import { eq, sql, count, desc, and, gte } from "drizzle-orm";
import { CreateLinkForm } from "./components/CreateLinkForm";
import { CopyButton } from "./components/CopyButton";
import { QrButton } from "@/app/(dashboard)/components/QrButton";
import { EditLinkForm } from "./components/EditLinkForm";
import { DeleteLinkButton } from "./components/DeleteLinkButton";
import { Pagination } from "./components/Pagination";
import { StatCard, StatGrid } from "@/app/(dashboard)/components/StatCard";
import { TimeSeriesChart } from "@/app/(dashboard)/components/TimeSeriesChart";
import { LinkCard } from "@/app/(dashboard)/components/LinkCard";
import Link from "next/link";
import { fillMissingDays, getStartDate, parseDaysParam, aggregateTopN } from "@/lib/analytics";
import { Card } from "@/app/(dashboard)/components/ui/card";
import { Badge } from "@/app/(dashboard)/components/ui/badge";
import { BreakdownCard } from "@/app/(dashboard)/components/BreakdownCard";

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
  const avgPerDay = days > 0 ? (totalWindowClicks / days).toFixed(1) : "0";

  // Breakdowns (scoped to user + window, Top 10)
  const [rawCities, rawSources, rawDevices, rawBrowsers] = await Promise.all([
    db
      .select({ key: clicks.city, count: sql<number>`count(*)`.mapWith(Number) })
      .from(clicks)
      .innerJoin(links, eq(clicks.linkId, links.id))
      .where(and(eq(links.userId, session.userId), gte(clicks.timestamp, startDate)))
      .groupBy(clicks.city)
      .orderBy(sql`count(*) desc`)
      .limit(10),
    db
      .select({ key: clicks.source, count: sql<number>`count(*)`.mapWith(Number) })
      .from(clicks)
      .innerJoin(links, eq(clicks.linkId, links.id))
      .where(and(eq(links.userId, session.userId), gte(clicks.timestamp, startDate)))
      .groupBy(clicks.source)
      .orderBy(sql`count(*) desc`)
      .limit(10),
    db
      .select({ key: clicks.deviceType, count: sql<number>`count(*)`.mapWith(Number) })
      .from(clicks)
      .innerJoin(links, eq(clicks.linkId, links.id))
      .where(and(eq(links.userId, session.userId), gte(clicks.timestamp, startDate)))
      .groupBy(clicks.deviceType)
      .orderBy(sql`count(*) desc`)
      .limit(10),
    db
      .select({ key: clicks.browser, count: sql<number>`count(*)`.mapWith(Number) })
      .from(clicks)
      .innerJoin(links, eq(clicks.linkId, links.id))
      .where(and(eq(links.userId, session.userId), gte(clicks.timestamp, startDate)))
      .groupBy(clicks.browser)
      .orderBy(sql`count(*) desc`)
      .limit(10),
  ]);

  const topCities = aggregateTopN(rawCities as { key: string | null; count: number }[], 10);
  const topSources = aggregateTopN(rawSources as { key: string | null; count: number }[], 10);
  const topDevices = aggregateTopN(rawDevices as { key: string | null; count: number }[], 10);
  const topBrowsers = aggregateTopN(rawBrowsers as { key: string | null; count: number }[], 10);

  function buildDaysHref(nextDays: number) {
    const p = new URLSearchParams();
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

  const totalResult = await db.select({ value: count() }).from(links).where(eq(links.userId, session.userId));
  const total = totalResult[0]?.value ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const currentPage = Math.min(page, totalPages);
  const effectiveOffset = (currentPage - 1) * limit;

  const rows =
    total === 0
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
      {/* Header */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Dashboard</h1>
          <Badge variant="default">Cobalt</Badge>
        </div>
        <p className="text-sm text-muted">Manage short links and watch click velocity.</p>
      </div>

      {/* Stats */}
      <StatGrid>
        <StatCard label="Total links" value={total} hint={`${total === 1 ? "link" : "links"} owned`} />
        <StatCard
          label={`Clicks · last ${days}d`}
          value={totalWindowClicks}
          hint={`${avgPerDay} per day avg`}
        />
        <StatCard label="Window" value={`${days} days`} hint={totalWindowClicks === 0 ? "No clicks yet" : "Clicks per day below"} />
      </StatGrid>

      <CreateLinkForm />

      <TimeSeriesChart
        timeSeries={timeSeries}
        days={days}
        totalWindowClicks={totalWindowClicks}
        buildDaysHref={buildDaysHref}
        ariaLabel="Global analytics"
        title="Global Clicks"
        subtitle={`Clicks per day across all links · last ${days} days · ${totalWindowClicks} total`}
      />

      <div className="grid gap-4 md:grid-cols-2">
        <BreakdownCard
          title="Top Cities"
          description={`City breakdown · last ${days} days`}
          rows={topCities}
          emptyLabel="No city data yet — share your links to start tracking."
          testIdPrefix="cities"
        />
        <BreakdownCard
          title="Top Social Sources"
          description={`Social source · last ${days} days`}
          rows={topSources}
          emptyLabel="No source data yet — share with utm_source or referer."
          testIdPrefix="sources"
        />
        <BreakdownCard
          title="Devices"
          description={`Device split · last ${days} days`}
          rows={topDevices}
          emptyLabel="No device data yet."
          testIdPrefix="devices"
        />
        <BreakdownCard
          title="Browsers"
          description={`Browser split · last ${days} days`}
          rows={topBrowsers}
          emptyLabel="No browser data yet."
          testIdPrefix="browsers"
        />
      </div>

      {total === 0 ? (
        <Card className="p-8 text-center border-dashed">
          <div className="mx-auto max-w-md space-y-3">
            <div className="mx-auto size-10 rounded-full bg-accent-soft flex items-center justify-center text-accent">
              <span aria-hidden>↗</span>
            </div>
            <p className="text-sm font-medium text-foreground">No links yet</p>
            <p className="text-sm text-muted">
              You haven&apos;t created any links yet. Create your first short link to start tracking clicks.
            </p>
            <p className="text-xs text-muted">Your links will appear below with slug, target, created date and total clicks.</p>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          {/* Desktop table */}
          <div className="hidden lg:block overflow-x-auto rounded-[var(--radius-card)] border border-border bg-surface shadow-sm">
            <table className="min-w-full text-sm">
              <thead className="bg-background text-left text-xs font-medium text-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Slug
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Target URL
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Created
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Clicks
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Short URL
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {rows.map((row) => (
                  <tr key={row.id} className="hover:bg-background">
                    <td className="px-4 py-3 font-mono text-xs font-medium text-foreground">
                      <Link href={buildDetailHref(row.slug)} className="hover:text-accent hover:underline overflow-wrap-anywhere">
                        /{row.slug}
                      </Link>
                      <a
                        href={`/${row.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ml-2 inline-flex size-6 items-center justify-center rounded-full border border-border bg-background text-[10px] text-muted hover:text-foreground hover:border-accent"
                        title={`Open short URL /${row.slug}`}
                        aria-label={`Open short URL /${row.slug}`}
                      >
                        ↗
                      </a>
                    </td>
                    <td className="px-4 py-3 max-w-[260px] truncate text-xs text-muted" title={row.targetUrl}>
                      {row.targetUrl}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted">{new Date(row.createdAt).toLocaleDateString()}</td>
                    <td className="px-4 py-3">
                      <Badge variant="neutral">{row.totalClicks}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <CopyButton slug={row.slug} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <QrButton slug={row.slug} />
                        <EditLinkForm linkId={row.id} initialTargetUrl={row.targetUrl} slug={row.slug} />
                        <DeleteLinkButton linkId={row.id} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="grid gap-3 lg:hidden">
            {rows.map((row) => (
              <LinkCard key={row.id} row={row} detailHref={buildDetailHref(row.slug)} />
            ))}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <p className="text-xs text-muted">
              Page {currentPage} of {totalPages} · {total} {total === 1 ? "link" : "links"}
            </p>
            <Pagination currentPage={currentPage} totalPages={totalPages} searchParams={params as Record<string, string | undefined>} />
          </div>
        </div>
      )}

      {total > 0 && !hasLinks && (
        <Card className="p-8 text-center border-dashed">
          <p className="text-sm text-foreground">No links on this page.</p>
          <Link href="?page=1" className="text-xs text-accent underline">
            Go to first page
          </Link>
        </Card>
      )}
    </div>
  );
}
