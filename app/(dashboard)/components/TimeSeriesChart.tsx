import Link from "next/link";

type Point = { date: string; clicks: number };

export function TimeSeriesChart({
  timeSeries,
  days,
  totalWindowClicks,
  buildDaysHref,
  ariaLabel,
  title,
  subtitle,
}: {
  timeSeries: Point[];
  days: 7 | 30;
  totalWindowClicks: number;
  buildDaysHref?: (d: number) => string;
  ariaLabel: string;
  title: string;
  subtitle: string;
}) {
  const maxClicks = Math.max(...timeSeries.map((p) => p.clicks), 1);

  return (
    <section aria-label={ariaLabel} className="rounded-[var(--radius-card)] border border-border bg-surface p-4 sm:p-5 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4 min-w-0">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold tracking-tight text-foreground">{title}</h2>
          <p className="text-xs text-muted">{subtitle}</p>
        </div>
        {buildDaysHref ? (
          <div className="flex items-center gap-1 rounded-full border border-border bg-background p-1 self-start sm:self-auto">
            <Link
              href={buildDaysHref(7)}
              aria-current={days === 7 ? "true" : undefined}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                days === 7
                  ? "bg-accent text-on-accent shadow-sm"
                  : "text-muted hover:bg-surface hover:text-foreground"
              }`}
            >
              7d
            </Link>
            <Link
              href={buildDaysHref(30)}
              aria-current={days === 30 ? "true" : undefined}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                days === 30
                  ? "bg-accent text-on-accent shadow-sm"
                  : "text-muted hover:bg-surface hover:text-foreground"
              }`}
            >
              30d
            </Link>
          </div>
        ) : null}
      </div>

      <div
        className="flex items-end gap-[2px] sm:gap-1 h-32 sm:h-36 border-b border-border pb-2"
        aria-label={`Clicks per day chart for last ${days} days`}
        role="img"
      >
        {timeSeries.map((point) => {
          const heightPct = point.clicks === 0 ? 2 : Math.max(6, (point.clicks / maxClicks) * 100);
          return (
            <div key={point.date} className="flex-1 flex flex-col items-center gap-1 min-w-0">
              <div
                className="w-full rounded-t bg-accent hover:bg-accent-hover transition-colors"
                style={{ height: `${heightPct}%`, minHeight: point.clicks === 0 ? "2px" : "6px" }}
                title={`${point.date}: ${point.clicks} clicks`}
                aria-label={`${point.date}: ${point.clicks} clicks`}
                data-testid={`bar-${point.date}`}
                tabIndex={0}
              />
              <span className="hidden sm:block text-[11px] text-muted truncate w-full text-center">{point.date.slice(5)}</span>
            </div>
          );
        })}
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="min-w-full text-xs">
          <thead className="text-muted">
            <tr>
              <th scope="col" className="text-left font-medium py-1 pr-4">
                Date
              </th>
              <th scope="col" className="text-right font-medium py-1">
                Clicks
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {timeSeries.map((point) => (
              <tr key={point.date} className="hover:bg-background">
                <td className="py-1 pr-4 font-mono text-foreground/80">{point.date}</td>
                <td className="py-1 text-right font-medium text-foreground" data-testid={`clicks-${point.date}`}>
                  {point.clicks}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {totalWindowClicks === 0 && (
        <p className="mt-4 text-center text-xs text-muted">No clicks yet — share your short links to start tracking.</p>
      )}
    </section>
  );
}
