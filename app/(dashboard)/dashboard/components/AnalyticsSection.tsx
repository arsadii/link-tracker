import { TimeSeriesChart } from "@/app/(dashboard)/components/TimeSeriesChart";
import { BreakdownCard } from "@/app/(dashboard)/components/BreakdownCard";
import type { TimeSeriesPoint } from "@/lib/analytics";
import type { Breakdowns } from "../lib/queries";

export function AnalyticsSection({
  timeSeries,
  days,
  totalWindowClicks,
  breakdowns,
  buildDaysHref,
}: {
  timeSeries: TimeSeriesPoint[];
  days: 7 | 30;
  totalWindowClicks: number;
  breakdowns: Breakdowns;
  buildDaysHref: (nextDays: number) => string;
}) {
  return (
    <div className="space-y-4">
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
          rows={breakdowns.topCities}
          emptyLabel="No city data yet — share your links to start tracking."
          testIdPrefix="cities"
        />
        <BreakdownCard
          title="Top Social Sources"
          description={`Social source · last ${days} days`}
          rows={breakdowns.topSources}
          emptyLabel="No source data yet — share with utm_source or referer."
          testIdPrefix="sources"
        />
        <BreakdownCard
          title="Devices"
          description={`Device split · last ${days} days`}
          rows={breakdowns.topDevices}
          emptyLabel="No device data yet."
          testIdPrefix="devices"
        />
        <BreakdownCard
          title="Browsers"
          description={`Browser split · last ${days} days`}
          rows={breakdowns.topBrowsers}
          emptyLabel="No browser data yet."
          testIdPrefix="browsers"
        />
      </div>
    </div>
  );
}
