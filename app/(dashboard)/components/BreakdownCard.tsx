import { Card, CardHeader, CardTitle, CardDescription } from "./ui/card";
import { Badge } from "./ui/badge";

export type BreakdownPoint = { key: string; count: number };

export function BreakdownCard({
  title,
  description,
  rows,
  emptyLabel,
  testIdPrefix,
}: {
  title: string;
  description: string;
  rows: BreakdownPoint[];
  emptyLabel: string;
  testIdPrefix: string;
}) {
  const max = Math.max(...rows.map((r) => r.count), 1);
  const total = rows.reduce((a, b) => a + b.count, 0);

  return (
    <Card className="p-4 sm:p-5">
      <CardHeader className="p-0 pb-3">
        <div className="flex items-center justify-between gap-3">
          <CardTitle>{title}</CardTitle>
          <Badge variant="neutral">{total} clicks</Badge>
        </div>
        <CardDescription>{description}</CardDescription>
      </CardHeader>

      {rows.length === 0 || total === 0 ? (
        <p className="py-6 text-center text-xs text-muted" data-testid={`${testIdPrefix}-empty`}>
          {emptyLabel}
        </p>
      ) : (
        <div className="space-y-2">
          {rows.map((row) => {
            const pct = Math.round((row.count / max) * 100);
            const share = total > 0 ? ((row.count / total) * 100).toFixed(1) : "0";
            return (
              <div
                key={row.key}
                className="flex items-center gap-3"
                data-testid={`${testIdPrefix}-row-${row.key}`}
              >
                <span className="w-28 shrink-0 truncate text-xs font-medium text-foreground" title={row.key}>
                  {row.key}
                </span>
                <div className="flex-1 h-2 rounded-full bg-background border border-border overflow-hidden">
                  <div
                    className="h-full bg-accent"
                    style={{ width: `${Math.max(4, pct)}%` }}
                    aria-label={`${row.key}: ${row.count} clicks`}
                  />
                </div>
                <span className="w-16 shrink-0 text-right text-xs text-muted" data-testid={`${testIdPrefix}-count-${row.key}`}>
                  {row.count} <span className="text-[11px]">({share}%)</span>
                </span>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-4 overflow-x-auto">
        <table className="min-w-full text-xs">
          <thead className="text-muted">
            <tr>
              <th scope="col" className="text-left font-medium py-1 pr-4">
                {title}
              </th>
              <th scope="col" className="text-right font-medium py-1">
                Count
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {rows.map((row) => (
              <tr key={row.key} className="hover:bg-background">
                <td className="py-1 pr-4 font-mono text-foreground/80">{row.key}</td>
                <td className="py-1 text-right font-medium text-foreground">{row.count}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={2} className="py-3 text-center text-muted">
                  No data yet — share your links to start tracking.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
