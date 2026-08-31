import Link from "next/link";
import { Badge } from "@/app/(dashboard)/components/ui/badge";
import { CopyButton } from "./CopyButton";
import { QrButton } from "@/app/(dashboard)/components/QrButton";
import { EditLinkForm } from "./EditLinkForm";
import { DeleteLinkButton } from "./DeleteLinkButton";
import type { LinkRow } from "../lib/queries";

export function LinksTable({
  rows,
  buildDetailHref,
}: {
  rows: LinkRow[];
  buildDetailHref: (slug: string) => string;
}) {
  return (
    <div className="hidden lg:block overflow-x-auto rounded-[var(--radius-card)] border border-border bg-surface shadow-sm">
      <table className="min-w-full text-sm">
        <thead className="bg-background text-left text-xs font-medium text-muted">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">
              Slug
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Target URL
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Created
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Clicks
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Short URL
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/60">
          {rows.map((row) => (
            <tr key={row.id} className="hover:bg-background">
              <td className="px-4 py-3 font-mono text-xs font-medium text-foreground">
                <Link
                  href={buildDetailHref(row.slug)}
                  className="hover:text-accent hover:underline overflow-wrap-anywhere"
                >
                  /{row.slug}
                </Link>
                <a
                  href={`/${row.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ml-2 inline-flex size-6 items-center justify-center rounded-full border border-border bg-background text-[10px] text-muted hover:text-foreground hover:border-accent"
                  title={`Open short URL /${row.slug}`}
                  aria-label={`Open short URL /${row.slug}`}
                >
                  ↗
                </a>
              </td>
              <td className="px-4 py-3 max-w-[260px] truncate text-xs text-muted" title={row.targetUrl}>
                {row.targetUrl}
              </td>
              <td className="px-4 py-3 text-xs text-muted">
                {new Date(row.createdAt).toLocaleDateString()}
              </td>
              <td className="px-4 py-3">
                <Badge variant="neutral">{row.totalClicks}</Badge>
              </td>
              <td className="px-4 py-3">
                <CopyButton slug={row.slug} />
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-1.5">
                  <QrButton slug={row.slug} />
                  <EditLinkForm linkId={row.id} initialTargetUrl={row.targetUrl} slug={row.slug} />
                  <DeleteLinkButton linkId={row.id} />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
