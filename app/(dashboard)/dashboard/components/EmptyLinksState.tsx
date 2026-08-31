import { Card } from "@/app/(dashboard)/components/ui/card";

export function EmptyLinksState() {
  return (
    <Card className="p-8 text-center border-dashed">
      <div className="mx-auto max-w-md space-y-3">
        <div className="mx-auto size-10 rounded-full bg-accent-soft flex items-center justify-center text-accent">
          <span aria-hidden>↗</span>
        </div>
        <p className="text-sm font-medium text-foreground">No links yet</p>
        <p className="text-sm text-muted">
          You haven&apos;t created any links yet. Create your first short link to start tracking clicks.
        </p>
        <p className="text-xs text-muted">
          Your links will appear below with slug, target, created date and total clicks.
        </p>
      </div>
    </Card>
  );
}
