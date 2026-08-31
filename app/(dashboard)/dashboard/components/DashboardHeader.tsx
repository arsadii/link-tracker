import { Badge } from "@/app/(dashboard)/components/ui/badge";

export function DashboardHeader() {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Dashboard</h1>
        <Badge variant="default">Cobalt</Badge>
      </div>
      <p className="text-sm text-muted">Manage short links and watch click velocity.</p>
    </div>
  );
}
