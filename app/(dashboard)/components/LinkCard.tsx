import Link from "next/link";
import { Card } from "./ui/card";
import { Badge } from "./ui/badge";
import { CopyButton } from "../dashboard/components/CopyButton";
import { QrButton } from "./QrButton";
import { EditLinkForm } from "../dashboard/components/EditLinkForm";
import { DeleteLinkButton } from "../dashboard/components/DeleteLinkButton";

type Row = {
  id: string;
  slug: string;
  targetUrl: string;
  createdAt: Date | string;
  totalClicks: number;
};

export function LinkCard({ row, detailHref }: { row: Row; detailHref: string }) {
  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-start justify-between gap-3 min-w-0">
        <Link href={detailHref} className="min-w-0">
          <span className="font-mono text-sm font-semibold text-foreground hover:text-accent hover:underline overflow-wrap-anywhere">
            /{row.slug}
          </span>
        </Link>
        <Badge variant="neutral" className="shrink-0">
          {row.totalClicks} clicks
        </Badge>
      </div>
      <a
        href={row.targetUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="block text-xs text-muted hover:text-foreground truncate overflow-wrap-anywhere"
        title={row.targetUrl}
      >
        {row.targetUrl}
      </a>
      <div className="flex items-center gap-2 text-[11px] text-muted">
        <span>{new Date(row.createdAt).toLocaleDateString()}</span>
        <span className="size-1 rounded-full bg-border" aria-hidden />
        <a
          href={`/${row.slug}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-accent hover:underline"
        >
          Open /{row.slug} ↗
        </a>
      </div>
      <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-border">
        <CopyButton slug={row.slug} />
        <QrButton slug={row.slug} />
        <EditLinkForm linkId={row.id} initialTargetUrl={row.targetUrl} slug={row.slug} />
        <DeleteLinkButton linkId={row.id} />
      </div>
    </Card>
  );
}
