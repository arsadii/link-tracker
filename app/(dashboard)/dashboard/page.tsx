import { verifySession } from "@/lib/dal";
import { getStartDate, parseDaysParam } from "@/lib/analytics";
import Link from "next/link";
import { Card } from "@/app/(dashboard)/components/ui/card";
import { StatCard, StatGrid } from "@/app/(dashboard)/components/StatCard";
import { LinkCard } from "@/app/(dashboard)/components/LinkCard";
import { Pagination } from "./components/Pagination";
import { CreateLinkForm } from "./components/CreateLinkForm";
import { DashboardHeader } from "./components/DashboardHeader";
import { AnalyticsSection } from "./components/AnalyticsSection";
import { LinksTable } from "./components/LinksTable";
import { EmptyLinksState } from "./components/EmptyLinksState";
import { getBreakdowns, getLinksPage, getWindowAnalytics } from "./lib/queries";

const LINKS_PER_PAGE = 10;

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

  const now = new Date();
  const startDate = getStartDate(days, now);

  const [analytics, breakdowns, linksPage] = await Promise.all([
    getWindowAnalytics(session.userId, startDate, days, now),
    getBreakdowns(session.userId, startDate),
    getLinksPage(session.userId, page, LINKS_PER_PAGE),
  ]);

  const { timeSeries, totalWindowClicks, avgPerDay } = analytics;
  const { rows, total, totalPages, currentPage, hasLinks } = linksPage;

  function buildDaysHref(nextDays: number) {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params as Record<string, string | undefined>)) {
      if (value !== undefined && value !== "" && key !== "days") {
        query.set(key, value);
      }
    }
    query.set("days", String(nextDays));
    return `?${query.toString()}`;
  }

  function buildDetailHref(slug: string) {
    const query = new URLSearchParams();
    if (params.days) query.set("days", String(params.days));
    const qs = query.toString();
    return `/dashboard/${encodeURIComponent(slug)}${qs ? `?${qs}` : ""}`;
  }

  return (
    <div className="space-y-6">
      <DashboardHeader />

      <StatGrid>
        <StatCard label="Total links" value={total} hint={`${total === 1 ? "link" : "links"} owned`} />
        <StatCard
          label={`Clicks · last ${days}d`}
          value={totalWindowClicks}
          hint={`${avgPerDay} per day avg`}
        />
        <StatCard
          label="Window"
          value={`${days} days`}
          hint={totalWindowClicks === 0 ? "No clicks yet" : "Clicks per day below"}
        />
      </StatGrid>

      <CreateLinkForm />

      <AnalyticsSection
        timeSeries={timeSeries}
        days={days}
        totalWindowClicks={totalWindowClicks}
        breakdowns={breakdowns}
        buildDaysHref={buildDaysHref}
      />

      {total === 0 ? (
        <EmptyLinksState />
      ) : (
        <div className="space-y-4">
          <LinksTable rows={rows} buildDetailHref={buildDetailHref} />

          <div className="grid gap-3 lg:hidden">
            {rows.map((row) => (
              <LinkCard key={row.id} row={row} detailHref={buildDetailHref(row.slug)} />
            ))}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <p className="text-xs text-muted">
              Page {currentPage} of {totalPages} · {total} {total === 1 ? "link" : "links"}
            </p>
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              searchParams={params as Record<string, string | undefined>}
            />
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
