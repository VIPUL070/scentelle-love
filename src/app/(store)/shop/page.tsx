import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { ActiveFilters } from "@/components/store/active-filters";
import { CatalogToolbar } from "@/components/store/catalog-toolbar";
import { FilterPanel } from "@/components/store/filter-panel";
import { Pagination } from "@/components/store/pagination";
import { ProductCard } from "@/components/store/product-card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EMPTY_FILTERS, catalogHref, hasActiveFilters, isFilteredView, parseCatalogParams, type RawSearchParams } from "@/lib/catalog";
import { getCatalog, getCatalogFacets } from "@/lib/queries/products";

interface ShopPageProps {
  searchParams: Promise<RawSearchParams>;
}

export async function generateMetadata({ searchParams }: ShopPageProps): Promise<Metadata> {
  const filters = parseCatalogParams(await searchParams);
  return {
    title: filters.q ? `Search: ${filters.q}` : "Shop",
    description: "Browse every hand-poured soy candle: filter by scent family, wax, size and price.",
    alternates: { canonical: "/shop" },
    // Filtered, sorted and paged URLs are views of the same list: keep them out of search results.
    robots: isFilteredView(filters) ? { index: false, follow: true } : undefined,
  };
}

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const filters = parseCatalogParams(await searchParams);
  const [catalog, facets] = await Promise.all([getCatalog(filters), getCatalogFacets()]);

  const categoryName = filters.category
    ? (facets.categories.find((category) => category.slug === filters.category)?.name ?? null)
    : null;
  const filtered = hasActiveFilters(filters);
  const heading = categoryName && filters.scents.length === 0 && !filters.q ? categoryName : "All candles";

  return (
    <div className="container-page py-10 sm:py-14">
      <header className="max-w-2xl">
        <h1 className="font-display text-display-md">{heading}</h1>
        <p className="mt-3 text-candle-muted" aria-live="polite">
          {catalog.total === 0
            ? "No candles match."
            : `${catalog.total} ${catalog.total === 1 ? "candle" : "candles"}${filtered ? " match" : ""}`}
        </p>
      </header>

      <div className="mt-8">
        <Suspense fallback={<Skeleton className="h-11 w-full" />}>
          <CatalogToolbar facets={facets} resultCount={catalog.total} />
        </Suspense>
      </div>

      {filtered && (
        <div className="mt-4">
          <ActiveFilters filters={filters} categoryName={categoryName} />
        </div>
      )}

      <div className="mt-10 grid gap-12 lg:grid-cols-[15rem_minmax(0,1fr)] xl:grid-cols-[16rem_minmax(0,1fr)]">
        <aside aria-label="Filters" className="hidden lg:block">
          <div className="sticky top-28 max-h-[calc(100dvh-8rem)] overflow-y-auto pb-6 pr-2 scrollbar-none">
            <Suspense fallback={<Skeleton className="h-96 w-full" />}>
              <FilterPanel facets={facets} idPrefix="side" />
            </Suspense>
          </div>
        </aside>

        <section aria-label="Products">
          {catalog.products.length > 0 ? (
            <>
              <ul className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 2xl:grid-cols-4">
                {catalog.products.map((product, index) => (
                  <li key={product.id} className="flex">
                    <ProductCard product={product} priority={index < 4} className="w-full" />
                  </li>
                ))}
              </ul>
              <Pagination filters={filters} page={catalog.page} pageCount={catalog.pageCount} />
            </>
          ) : (
            <div className="border border-candle-border bg-candle-surface px-6 py-16 text-center">
              <h2 className="font-display text-3xl">Nothing matches that</h2>
              <p className="mx-auto mt-3 max-w-md text-candle-muted">
                {filtered
                  ? "Try removing a filter or searching for a different note, like vanilla, amber or fig."
                  : "There are no candles in the shop yet. Please check back soon."}
              </p>
              <div className="mt-8 flex justify-center">
                {filtered ? (
                  <Button asChild>
                    <Link href={catalogHref(EMPTY_FILTERS)}>Clear filters</Link>
                  </Button>
                ) : (
                  <Button asChild variant="outline">
                    <Link href="/">Back to home</Link>
                  </Button>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
