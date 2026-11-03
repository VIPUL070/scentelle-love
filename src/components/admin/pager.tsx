import Link from "next/link";

import { cn } from "@/lib/utils";

/** Previous / next links that keep the other query parameters. Renders nothing for a single page. */
export function Pager({ page, pageCount, hrefFor }: { page: number; pageCount: number; hrefFor: (page: number) => string }) {
  if (pageCount <= 1) return null;
  const base = "inline-flex min-h-touch items-center border border-candle-border px-4 text-sm transition-colors";
  return (
    <nav aria-label="Pagination" className="mt-6 flex items-center justify-between gap-4 text-sm">
      {page > 1 ? (
        <Link href={hrefFor(page - 1)} rel="prev" className={cn(base, "hover:border-candle-primary")}>
          Previous
        </Link>
      ) : (
        <span aria-hidden="true" />
      )}
      <span className="text-candle-muted">
        Page {page} of {pageCount}
      </span>
      {page < pageCount ? (
        <Link href={hrefFor(page + 1)} rel="next" className={cn(base, "hover:border-candle-primary")}>
          Next
        </Link>
      ) : (
        <span aria-hidden="true" />
      )}
    </nav>
  );
}
