"use client";

import { useCallback, useEffect, useMemo, useRef, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { EMPTY_FILTERS, catalogHref, parseCatalogParams, searchParamsToRaw, type CatalogFilters } from "@/lib/catalog";

/**
 * Catalog filters as read from (and written to) the URL. Every control calls `update(patch)`;
 * the shop page re-renders on the server with the new query string: no client-side state to keep in sync.
 */
export function useCatalogParams() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const filters = useMemo(() => parseCatalogParams(searchParamsToRaw(searchParams)), [searchParams]);

  // Debounced callers fire later than the render that created them: always patch the *latest* filters.
  const latest = useRef(filters);
  useEffect(() => {
    latest.current = filters;
  }, [filters]);

  const update = useCallback(
    (patch: Partial<CatalogFilters>) => {
      startTransition(() => {
        router.replace(catalogHref(latest.current, patch), { scroll: false });
      });
    },
    [router],
  );

  /** Reset every filter and the search text, keeping the chosen sort order. */
  const clearAll = useCallback(() => {
    update({ ...EMPTY_FILTERS, sort: latest.current.sort });
  }, [update]);

  return { filters, update, clearAll, isPending };
}
