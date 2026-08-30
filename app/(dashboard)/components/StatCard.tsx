import { Card } from "./ui/card";

export function StatCard({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <Card className="p-4 border-l-2 border-l-accent/30">
      <p className="text-[11px] font-medium tracking-widest uppercase text-muted">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight text-foreground overflow-wrap-anywhere">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </Card>
  );
}

export function StatGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{children}</div>;
}
