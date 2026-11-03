"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Search, SlidersHorizontal, X } from "lucide-react";

import { FilterPanel } from "@/components/store/filter-panel";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useDebouncedValue } from "@/hooks/use-debounce";
import { useCatalogParams } from "@/hooks/use-catalog-params";
import { SORT_OPTIONS, activeFilterCount, type SortValue } from "@/lib/catalog";
import type { CatalogFacets } from "@/lib/queries/products";
import { cn } from "@/lib/utils";

interface CatalogToolbarProps {
  facets: Pick<CatalogFacets, "waxTypes" | "categories" | "priceMinInCents" | "priceMaxInCents">;
  resultCount: number;
}

/** Search (debounced), sort, and (below `lg`) the button that opens the filter sheet. */
export function CatalogToolbar({ facets, resultCount }: CatalogToolbarProps) {
  const { filters, update, isPending } = useCatalogParams();
  const activeCount = activeFilterCount(filters);

  // Local text for instant typing; the URL (and the server render) follows 350ms after the last keystroke.
  const urlQuery = filters.q;
  const [query, setQuery] = useState(urlQuery);
  const debouncedQuery = useDebouncedValue(query, 350);
  const lastPushed = useRef(urlQuery);
  const updateRef = useRef(update);
  useEffect(() => {
    updateRef.current = update;
  }, [update]);

  useEffect(() => {
    const trimmed = debouncedQuery.trim().replace(/\s+/g, " ");
    if (trimmed !== lastPushed.current) {
      lastPushed.current = trimmed;
      updateRef.current({ q: trimmed });
    }
  }, [debouncedQuery]);

  // The URL changed from elsewhere ("Clear filters", a chip, back/forward): show it in the box.
  useEffect(() => {
    if (urlQuery !== lastPushed.current) {
      lastPushed.current = urlQuery;
      setQuery(urlQuery);
    }
  }, [urlQuery]);

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center" aria-busy={isPending}>
      <form role="search" onSubmit={(event) => event.preventDefault()} className="relative flex-1">
        <label htmlFor="catalog-search" className="sr-only">
          Search candles by name, scent or note
        </label>
        <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-candle-muted" strokeWidth={1.5} aria-hidden="true" />
        <input
          id="catalog-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search by name, scent or note"
          autoComplete="off"
          enterKeyHint="search"
          className="h-11 w-full border border-candle-border bg-candle-canvas pl-11 pr-11 text-sm transition-colors placeholder:text-candle-muted/70 hover:border-candle-muted/50 focus-visible:border-candle-primary [&::-webkit-search-cancel-button]:hidden"
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => setQuery("")}
            className="absolute right-0 top-0 inline-flex size-11 items-center justify-center text-candle-muted hover:text-candle-primary"
          >
            <X className="size-4" strokeWidth={1.5} />
          </button>
        )}
      </form>

      <div className="flex gap-3">
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="outline" className="flex-1 sm:flex-none lg:hidden">
              <SlidersHorizontal aria-hidden="true" />
              Filters
              {activeCount > 0 && (
                <span className="ml-1 inline-flex size-5 items-center justify-center rounded-full bg-candle-primary text-[0.6875rem] text-candle-canvas">
                  {activeCount}
                </span>
              )}
            </Button>
          </SheetTrigger>
          <SheetContent side="bottom" aria-describedby="filter-sheet-description" className="max-h-[88dvh]">
            <SheetHeader className="border-b border-candle-border">
              <SheetTitle>Filters</SheetTitle>
              <SheetDescription id="filter-sheet-description">Results update as you choose.</SheetDescription>
            </SheetHeader>
            <div className="flex-1 overflow-y-auto px-6 py-6">
              <FilterPanel facets={facets} idPrefix="sheet" />
            </div>
            <SheetFooter>
              <SheetClose asChild>
                <Button size="lg" fullWidth>
                  Show {resultCount} {resultCount === 1 ? "candle" : "candles"}
                </Button>
              </SheetClose>
            </SheetFooter>
          </SheetContent>
        </Sheet>

        <div className="relative flex-1 sm:w-56 sm:flex-none">
          <label htmlFor="catalog-sort" className="sr-only">
            Sort by
          </label>
          <select
            id="catalog-sort"
            value={filters.sort}
            onChange={(event) => update({ sort: event.target.value as SortValue })}
            className={cn(
              "h-11 w-full appearance-none border border-candle-border bg-candle-canvas pl-4 pr-10 text-sm transition-colors hover:border-candle-muted/50 focus-visible:border-candle-primary",
            )}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-candle-muted" strokeWidth={1.5} aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
