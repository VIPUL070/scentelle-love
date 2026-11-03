import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { catalogHref, type CatalogFilters } from "@/lib/catalog";
import { cn } from "@/lib/utils";

interface PaginationProps {
  filters: CatalogFilters;
  page: number;
  pageCount: number;
}

/** 1 … 4 5 [6] 7 8 … 20: always the first, last and a window around the current page. */
function pageWindow(current: number, count: number): (number | "gap")[] {
  const wanted = new Set<number>([1, count, current - 1, current, current + 1]);
  const pages = [...wanted].filter((page) => page >= 1 && page <= count).sort((a, b) => a - b);
  const result: (number | "gap")[] = [];
  pages.forEach((page, index) => {
    const previous = pages[index - 1];
    if (previous !== undefined && page - previous > 1) result.push("gap");
    result.push(page);
  });
  return result;
}

const cell = "inline-flex min-h-touch min-w-touch items-center justify-center px-3 text-sm transition-colors";

/** Plain links (server-rendered, crawlable, no JS needed). Renders nothing for a single page. */
export function Pagination({ filters, page, pageCount }: PaginationProps) {
  if (pageCount <= 1) return null;

  const href = (target: number) => catalogHref(filters, { page: target });

  return (
    <nav aria-label="Pagination" className="mt-14 flex items-center justify-center gap-1">
      {page > 1 ? (
        <Link href={href(page - 1)} rel="prev" aria-label="Previous page" className={cn(cell, "hover:bg-candle-surface")}>
          <ChevronLeft className="size-4" strokeWidth={1.5} />
        </Link>
      ) : (
        <span aria-hidden="true" className={cn(cell, "text-candle-border")}>
          <ChevronLeft className="size-4" strokeWidth={1.5} />
        </span>
      )}

      {pageWindow(page, pageCount).map((entry, index) =>
        entry === "gap" ? (
          <span key={`gap-${index}`} aria-hidden="true" className={cn(cell, "px-1 text-candle-muted")}>
            …
          </span>
        ) : entry === page ? (
          <span key={entry} aria-current="page" className={cn(cell, "border border-candle-primary font-medium")}>
            {entry}
          </span>
        ) : (
          <Link key={entry} href={href(entry)} aria-label={`Page ${entry}`} className={cn(cell, "text-candle-muted hover:bg-candle-surface hover:text-candle-primary")}>
            {entry}
          </Link>
        ),
      )}

      {page < pageCount ? (
        <Link href={href(page + 1)} rel="next" aria-label="Next page" className={cn(cell, "hover:bg-candle-surface")}>
          <ChevronRight className="size-4" strokeWidth={1.5} />
        </Link>
      ) : (
        <span aria-hidden="true" className={cn(cell, "text-candle-border")}>
          <ChevronRight className="size-4" strokeWidth={1.5} />
        </span>
      )}
    </nav>
  );
}
