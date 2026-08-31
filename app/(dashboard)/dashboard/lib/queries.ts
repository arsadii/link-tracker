import { db } from "@/lib/db";
import { links, clicks } from "@/lib/schema";
import { eq, sql, count, desc, and, gte } from "drizzle-orm";
import {
  aggregateTopN,
  fillMissingDays,
  type BreakdownRow,
  type TimeSeriesPoint,
} from "@/lib/analytics";
import "server-only";

export type LinkRow = {
  id: string;
  slug: string;
  targetUrl: string;
  createdAt: Date;
  totalClicks: number;
};

export type WindowAnalytics = {
  timeSeries: TimeSeriesPoint[];
  totalWindowClicks: number;
  avgPerDay: string;
};

export type Breakdowns = {
  topCities: ReturnType<typeof aggregateTopN>;
  topSources: ReturnType<typeof aggregateTopN>;
  topDevices: ReturnType<typeof aggregateTopN>;
  topBrowsers: ReturnType<typeof aggregateTopN>;
};

export type LinksPage = {
  rows: LinkRow[];
  total: number;
  totalPages: number;
  currentPage: number;
  hasLinks: boolean;
};

export async function getWindowAnalytics(
  userId: string,
  startDate: Date,
  days: number,
  now: Date,
): Promise<WindowAnalytics> {
  const rawTimeSeries = await db
    .select({
      day: sql<string>`date_trunc('day', ${clicks.timestamp})::date`,
      clicks: sql<number>`count(*)`.mapWith(Number),
    })
    .from(clicks)
    .innerJoin(links, eq(clicks.linkId, links.id))
    .where(and(eq(links.userId, userId), gte(clicks.timestamp, startDate)))
    .groupBy(sql`date_trunc('day', ${clicks.timestamp})`)
    .orderBy(sql`date_trunc('day', ${clicks.timestamp})`);

  const timeSeries = fillMissingDays(rawTimeSeries, days, now);
  const totalWindowClicks = timeSeries.reduce((acc, point) => acc + point.clicks, 0);
  const avgPerDay = days > 0 ? (totalWindowClicks / days).toFixed(1) : "0";

  return { timeSeries, totalWindowClicks, avgPerDay };
}

export async function getBreakdowns(
  userId: string,
  startDate: Date,
): Promise<Breakdowns> {
  const where = and(eq(links.userId, userId), gte(clicks.timestamp, startDate));

  const [cities, sources, devices, browsers] = await Promise.all([
    db
      .select({ key: clicks.city, count: sql<number>`count(*)`.mapWith(Number) })
      .from(clicks)
      .innerJoin(links, eq(clicks.linkId, links.id))
      .where(where)
      .groupBy(clicks.city)
      .orderBy(sql`count(*) desc`)
      .limit(10),
    db
      .select({ key: clicks.source, count: sql<number>`count(*)`.mapWith(Number) })
      .from(clicks)
      .innerJoin(links, eq(clicks.linkId, links.id))
      .where(where)
      .groupBy(clicks.source)
      .orderBy(sql`count(*) desc`)
      .limit(10),
    db
      .select({ key: clicks.deviceType, count: sql<number>`count(*)`.mapWith(Number) })
      .from(clicks)
      .innerJoin(links, eq(clicks.linkId, links.id))
      .where(where)
      .groupBy(clicks.deviceType)
      .orderBy(sql`count(*) desc`)
      .limit(10),
    db
      .select({ key: clicks.browser, count: sql<number>`count(*)`.mapWith(Number) })
      .from(clicks)
      .innerJoin(links, eq(clicks.linkId, links.id))
      .where(where)
      .groupBy(clicks.browser)
      .orderBy(sql`count(*) desc`)
      .limit(10),
  ]);

  return {
    topCities: aggregateTopN(cities as BreakdownRow[], 10),
    topSources: aggregateTopN(sources as BreakdownRow[], 10),
    topDevices: aggregateTopN(devices as BreakdownRow[], 10),
    topBrowsers: aggregateTopN(browsers as BreakdownRow[], 10),
  };
}

export async function getLinksPage(
  userId: string,
  page: number,
  limit: number,
): Promise<LinksPage> {
  const totalResult = await db
    .select({ value: count() })
    .from(links)
    .where(eq(links.userId, userId));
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
          .where(eq(links.userId, userId))
          .groupBy(links.id)
          .orderBy(desc(links.createdAt))
          .limit(limit)
          .offset(effectiveOffset);

  return {
    rows: rows as LinkRow[],
    total,
    totalPages,
    currentPage,
    hasLinks: rows.length > 0,
  };
}
