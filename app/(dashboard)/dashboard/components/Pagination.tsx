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

  // Show window of pages (max 7) centered on current
  let windowPages = pages;
  if (totalPages > 7) {
    const start = Math.max(1, Math.min(currentPage - 3, totalPages - 6));
    const end = Math.min(totalPages, start + 6);
    windowPages = pages.slice(start - 1, end);
  }

  return (
    <nav className="flex items-center gap-2 text-sm" aria-label="Pagination">
      <Link
        href={buildHref(Math.max(1, currentPage - 1))}
        aria-disabled={currentPage <= 1}
        className={`rounded-md border px-3 py-1.5 ${
          currentPage <= 1
            ? "border-zinc-200 dark:border-zinc-800 text-zinc-400 pointer-events-none"
            : "border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800"
        }`}
      >
        Prev
      </Link>
      {windowPages.map((p) => (
        <Link
          key={p}
          href={buildHref(p)}
          aria-current={p === currentPage ? "page" : undefined}
          className={`rounded-md px-3 py-1.5 border ${
            p === currentPage
              ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 border-zinc-900 dark:border-zinc-100"
              : "border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          }`}
        >
          {p}
        </Link>
      ))}
      {totalPages > 7 && windowPages[windowPages.length - 1] !== totalPages && (
        <>
          <span className="px-1">…</span>
          <Link href={buildHref(totalPages)} className="rounded-md border border-zinc-200 dark:border-zinc-800 px-3 py-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800">
            {totalPages}
          </Link>
        </>
      )}
      <Link
        href={buildHref(Math.min(totalPages, currentPage + 1))}
        aria-disabled={currentPage >= totalPages}
        className={`rounded-md border px-3 py-1.5 ${
          currentPage >= totalPages
            ? "border-zinc-200 dark:border-zinc-800 text-zinc-400 pointer-events-none"
            : "border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800"
        }`}
      >
        Next
      </Link>
    </nav>
  );
}
