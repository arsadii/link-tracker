import Link from "next/link";

export function Pagination({
  currentPage,
  totalPages,
  searchParams,
}: {
  currentPage: number;
  totalPages: number;
  searchParams: Record<string, string | undefined>;
}) {
  function buildHref(page: number) {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(searchParams)) {
      if (v !== undefined && v !== "" && k !== "page") {
        params.set(k, v);
      }
    }
    params.set("page", String(page));
    return `?${params.toString()}`;
  }

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);
  let windowPages = pages;
  if (totalPages > 7) {
    const start = Math.max(1, Math.min(currentPage - 3, totalPages - 6));
    const end = Math.min(totalPages, start + 6);
    windowPages = pages.slice(start - 1, end);
  }

  return (
    <nav className="flex flex-wrap items-center gap-1.5 text-sm" aria-label="Pagination">
      <Link
        href={buildHref(Math.max(1, currentPage - 1))}
        aria-disabled={currentPage <= 1}
        className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
          currentPage <= 1
            ? "border-border text-muted pointer-events-none bg-surface"
            : "border-border bg-surface text-foreground hover:bg-background"
        }`}
      >
        Prev
      </Link>
      {windowPages.map((p) => (
        <Link
          key={p}
          href={buildHref(p)}
          aria-current={p === currentPage ? "page" : undefined}
          className={`min-w-8 rounded-full px-3 py-1.5 text-xs font-medium text-center border transition-colors ${
            p === currentPage
              ? "bg-accent text-on-accent border-accent shadow-sm"
              : "border-border bg-surface text-foreground hover:bg-background"
          }`}
        >
          {p}
        </Link>
      ))}
      {totalPages > 7 && windowPages[windowPages.length - 1] !== totalPages && (
        <>
          <span className="px-1 text-muted">…</span>
          <Link
            href={buildHref(totalPages)}
            className="rounded-full border border-border bg-surface px-3 py-1.5 text-xs hover:bg-background"
          >
            {totalPages}
          </Link>
        </>
      )}
      <Link
        href={buildHref(Math.min(totalPages, currentPage + 1))}
        aria-disabled={currentPage >= totalPages}
        className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
          currentPage >= totalPages
            ? "border-border text-muted pointer-events-none bg-surface"
            : "border-border bg-surface text-foreground hover:bg-background"
        }`}
      >
        Next
      </Link>
    </nav>
  );
}
