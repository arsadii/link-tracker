import { Card } from "./components/ui/card";

export default function DashboardLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="space-y-2">
        <div className="h-6 w-32 rounded bg-border" />
        <div className="h-4 w-64 rounded bg-border" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Card key={i} className="p-4 space-y-3">
            <div className="h-3 w-20 rounded bg-border" />
            <div className="h-7 w-12 rounded bg-border" />
            <div className="h-3 w-24 rounded bg-border" />
          </Card>
        ))}
      </div>
      <Card className="p-4 space-y-4">
        <div className="h-5 w-32 rounded bg-border" />
        <div className="h-4 w-48 rounded bg-border" />
        <div className="grid gap-2">
          <div className="h-32 rounded bg-border" />
        </div>
      </Card>
      <Card className="p-4 space-y-3">
        <div className="h-5 w-40 rounded bg-border" />
        <div className="h-10 rounded bg-border" />
      </Card>
    </div>
  );
}
