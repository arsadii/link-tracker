import { verifySession } from "@/lib/dal";
import { db } from "@/lib/db";
import { links, clicks } from "@/lib/schema";
import { eq, sql, count, and, gte } from "drizzle-orm";
import { notFound } from "next/navigation";
import Link from "next/link";
import { fillMissingDays, getStartDate, parseDaysParam, aggregateTopN } from "@/lib/analytics";
import { TimeSeriesChart } from "@/app/(dashboard)/components/TimeSeriesChart";
import { BreakdownCard } from "@/app/(dashboard)/components/BreakdownCard";
import { Card } from "@/app/(dashboard)/components/ui/card";
import { Badge } from "@/app/(dashboard)/components/ui/badge";
import { QrButton } from "@/app/(dashboard)/components/QrButton";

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
    .where(and(sql`lower(${links.slug}) = lower(${slug})`, eq(links.userId, session.userId)))
    .limit(1);

  const link = linkRows[0] as typeof links.$inferSelect | undefined;
  if (!link) {
    notFound();
  }
  const safeLink = link as typeof links.$inferSelect;

  const totalRows = await db.select({ value: count() }).from(clicks).where(eq(clicks.linkId, safeLink.id));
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

  const [rawCities, rawSources, rawDevices, rawBrowsers] = await Promise.all([
    db
      .select({ key: clicks.city, count: sql<number>`count(*)`.mapWith(Number) })
      .from(clicks)
      .where(and(eq(clicks.linkId, safeLink.id), gte(clicks.timestamp, startDate)))
      .groupBy(clicks.city)
      .orderBy(sql`count(*) desc`)
      .limit(10),
    db
      .select({ key: clicks.source, count: sql<number>`count(*)`.mapWith(Number) })
      .from(clicks)
      .where(and(eq(clicks.linkId, safeLink.id), gte(clicks.timestamp, startDate)))
      .groupBy(clicks.source)
      .orderBy(sql`count(*) desc`)
      .limit(10),
    db
      .select({ key: clicks.deviceType, count: sql<number>`count(*)`.mapWith(Number) })
      .from(clicks)
      .where(and(eq(clicks.linkId, safeLink.id), gte(clicks.timestamp, startDate)))
      .groupBy(clicks.deviceType)
      .orderBy(sql`count(*) desc`)
      .limit(10),
    db
      .select({ key: clicks.browser, count: sql<number>`count(*)`.mapWith(Number) })
      .from(clicks)
      .where(and(eq(clicks.linkId, safeLink.id), gte(clicks.timestamp, startDate)))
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
    for (const [k, v] of Object.entries(sp as Record<string, string | undefined>)) {
      if (v !== undefined && v !== "" && k !== "days") p.set(k, v);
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

  return (
    <div className="space-y-6">
      <Link href={backHref} className="inline-flex items-center gap-1 text-sm text-muted hover:text-foreground">
        <span aria-hidden>←</span> Back to dashboard
      </Link>

      <Card className="p-5">
        <div className="flex flex-col gap-3 min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground overflow-wrap-anywhere">/{safeLink.slug}</h1>
            <Badge variant="neutral">{totalClicks} total clicks</Badge>
            <Badge variant="default">/{safeLink.slug}</Badge>
            <QrButton slug={safeLink.slug} />
          </div>
          <a
            href={safeLink.targetUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-accent hover:underline break-all overflow-wrap-anywhere"
          >
            {safeLink.targetUrl} ↗
          </a>
          <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
            <span>Created {new Date(safeLink.createdAt).toLocaleDateString()}</span>
            <span className="size-1 rounded-full bg-border" aria-hidden />
            <span>
              Short URL{" "}
              <span className="font-mono text-foreground">/{safeLink.slug}</span>
            </span>
            <a
              href={`/${safeLink.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center rounded-full border border-border bg-background px-3 py-1 text-xs font-medium hover:border-accent hover:text-accent"
            >
              Open short link ↗
            </a>
          </div>
          <p className="text-sm font-medium text-foreground">Total Clicks: {totalClicks}</p>
        </div>
      </Card>

      <TimeSeriesChart
        timeSeries={timeSeries}
        days={days}
        totalWindowClicks={totalWindowClicks}
        buildDaysHref={buildDaysHref}
        ariaLabel="Per-link analytics"
        title="Clicks per day"
        subtitle={`Clicks per day for this link · last ${days} days · ${totalWindowClicks} total`}
      />

      <div className="grid gap-4 md:grid-cols-2">
        <BreakdownCard
          title="Top Cities"
          description={`City breakdown · last ${days} days`}
          rows={topCities}
          emptyLabel="No city data yet — share your links to start tracking."
          testIdPrefix="city-detail"
        />
        <BreakdownCard
          title="Top Social Sources"
          description={`Social source · last ${days} days`}
          rows={topSources}
          emptyLabel="No source data yet."
          testIdPrefix="source-detail"
        />
        <BreakdownCard
          title="Devices"
          description={`Device split · last ${days} days`}
          rows={topDevices}
          emptyLabel="No device data yet."
          testIdPrefix="device-detail"
        />
        <BreakdownCard
          title="Browsers"
          description={`Browser split · last ${days} days`}
          rows={topBrowsers}
          emptyLabel="No browser data yet."
          testIdPrefix="browser-detail"
        />
      </div>
    </div>
  );
}
