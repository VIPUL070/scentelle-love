import type { ProductCardData } from "@/lib/products";
import { SCENT_FAMILY_SLUGS, scentFamilyFromSlug, type ScentFamilyValue } from "@/lib/scent";

/**
 * Catalog filter state <-> URL. Pure functions (no React, no Prisma) shared by the shop page,
 * the client-side filter controls and the tests, so the URL is the single source of truth.
 *
 *   /shop?q=vanilla&scent=woody&scent=floral&wax=Soy&min=500&max=2000&instock=1&sort=price-asc&page=2
 *
 * Prices in the URL are in rupees (what people read); everything in code is integer paise.
 */

export const PAGE_SIZE = 12;

export const SORT_OPTIONS = [
  { value: "featured", label: "Featured" },
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
] as const;

export type SortValue = (typeof SORT_OPTIONS)[number]["value"];
export const DEFAULT_SORT: SortValue = "featured";

export type RawSearchParams = Record<string, string | string[] | undefined>;

export interface CatalogFilters {
  q: string;
  scents: ScentFamilyValue[];
  /** Exact `waxType` values as stored on products (the filter UI offers only existing ones). */
  waxes: string[];
  category: string | null;
  minPriceInCents: number | null;
  maxPriceInCents: number | null;
  inStock: boolean;
  sort: SortValue;
  page: number;
}

export const EMPTY_FILTERS: CatalogFilters = {
  q: "",
  scents: [],
  waxes: [],
  category: null,
  minPriceInCents: null,
  maxPriceInCents: null,
  inStock: false,
  sort: DEFAULT_SORT,
  page: 1,
};

const firstOf = (value: string | string[] | undefined): string | undefined =>
  Array.isArray(value) ? value[0] : value;

const allOf = (value: string | string[] | undefined): string[] =>
  value === undefined ? [] : Array.isArray(value) ? value : [value];

const unique = <T>(items: readonly T[]): T[] => [...new Set(items)];

function parseRupeesToPaise(value: string | undefined): number | null {
  if (value === undefined || value.trim() === "") return null;
  const rupees = Number(value);
  if (!Number.isFinite(rupees) || rupees < 0 || rupees > 10_000_000) return null;
  return Math.round(rupees * 100);
}

/** Tolerant parser: anything malformed in the URL falls back to a default instead of throwing. */
export function parseCatalogParams(raw: RawSearchParams): CatalogFilters {
  const scents = unique(
    allOf(raw.scent)
      .flatMap((value) => value.split(","))
      .map((slug) => scentFamilyFromSlug(slug.trim().toLowerCase()))
      .filter((family): family is ScentFamilyValue => family !== undefined),
  );

  const waxes = unique(
    allOf(raw.wax)
      .map((value) => value.trim())
      .filter((value) => value.length > 0 && value.length <= 80),
  ).slice(0, 10);

  const categoryRaw = firstOf(raw.category)?.trim().toLowerCase();
  const category = categoryRaw && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(categoryRaw) && categoryRaw.length <= 80 ? categoryRaw : null;

  let min = parseRupeesToPaise(firstOf(raw.min));
  let max = parseRupeesToPaise(firstOf(raw.max));
  if (min !== null && max !== null && min > max) [min, max] = [max, min];

  const sortRaw = firstOf(raw.sort);
  const sort = SORT_OPTIONS.find((option) => option.value === sortRaw)?.value ?? DEFAULT_SORT;

  const pageNumber = Number.parseInt(firstOf(raw.page) ?? "1", 10);
  const page = Number.isFinite(pageNumber) && pageNumber >= 1 ? Math.min(pageNumber, 1000) : 1;

  return {
    q: (firstOf(raw.q) ?? "").trim().replace(/\s+/g, " ").slice(0, 100),
    scents,
    waxes,
    category,
    minPriceInCents: min,
    maxPriceInCents: max,
    inStock: firstOf(raw.instock) === "1",
    sort,
    page,
  };
}

/** Group a `URLSearchParams` (which may repeat keys) into the shape `parseCatalogParams` expects. */
export function searchParamsToRaw(params: { forEach: (cb: (value: string, key: string) => void) => void }): RawSearchParams {
  const raw: Record<string, string[]> = {};
  params.forEach((value, key) => {
    (raw[key] ??= []).push(value);
  });
  return raw;
}

const rupees = (paise: number): string => String(Math.round(paise) / 100);

/** Only non-default values are written, so the default shop URL stays a clean `/shop`. */
export function filtersToParams(filters: CatalogFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  for (const scent of filters.scents) params.append("scent", SCENT_FAMILY_SLUGS[scent]);
  for (const wax of filters.waxes) params.append("wax", wax);
  if (filters.category) params.set("category", filters.category);
  if (filters.minPriceInCents !== null) params.set("min", rupees(filters.minPriceInCents));
  if (filters.maxPriceInCents !== null) params.set("max", rupees(filters.maxPriceInCents));
  if (filters.inStock) params.set("instock", "1");
  if (filters.sort !== DEFAULT_SORT) params.set("sort", filters.sort);
  if (filters.page > 1) params.set("page", String(filters.page));
  return params;
}

/** `/shop?…` for `filters` with `patch` applied. Changing anything but the page resets to page 1. */
export function catalogHref(filters: CatalogFilters, patch: Partial<CatalogFilters> = {}): string {
  const next: CatalogFilters = { ...filters, ...patch };
  if (!("page" in patch)) next.page = 1;
  const query = filtersToParams(next).toString();
  return query ? `/shop?${query}` : "/shop";
}

/** Number of sidebar filters in use (search text and sort are separate controls). */
export function activeFilterCount(filters: CatalogFilters): number {
  return (
    filters.scents.length +
    filters.waxes.length +
    (filters.category ? 1 : 0) +
    (filters.minPriceInCents !== null || filters.maxPriceInCents !== null ? 1 : 0) +
    (filters.inStock ? 1 : 0)
  );
}

export function hasActiveFilters(filters: CatalogFilters): boolean {
  return filters.q !== "" || activeFilterCount(filters) > 0;
}

/** True for any URL that isn't the plain, unfiltered first page, which search engines should skip. */
export function isFilteredView(filters: CatalogFilters): boolean {
  return hasActiveFilters(filters) || filters.sort !== DEFAULT_SORT || filters.page > 1;
}

export interface CatalogEntry {
  card: ProductCardData;
  isFeatured: boolean;
  createdAt: Date;
}

/** Sold-out products always sink to the bottom; ties fall back to newest, then title. */
export function sortEntries(entries: readonly CatalogEntry[], sort: SortValue): CatalogEntry[] {
  const byNewest = (a: CatalogEntry, b: CatalogEntry) =>
    b.createdAt.getTime() - a.createdAt.getTime() || a.card.title.localeCompare(b.card.title);

  const primary: Record<SortValue, (a: CatalogEntry, b: CatalogEntry) => number> = {
    featured: (a, b) => Number(b.isFeatured) - Number(a.isFeatured),
    newest: () => 0,
    "price-asc": (a, b) => a.card.priceInCents - b.card.priceInCents,
    "price-desc": (a, b) => b.card.priceInCents - a.card.priceInCents,
  };

  return [...entries].sort(
    (a, b) => Number(b.card.inStock) - Number(a.card.inStock) || primary[sort](a, b) || byNewest(a, b),
  );
}

export interface Page<T> {
  items: T[];
  page: number;
  pageCount: number;
  total: number;
}

/** Slice one page; an out-of-range page number is clamped to the last page. */
export function paginate<T>(items: readonly T[], page: number, pageSize = PAGE_SIZE): Page<T> {
  const total = items.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(Math.max(1, page), pageCount);
  return { items: items.slice((current - 1) * pageSize, current * pageSize), page: current, pageCount, total };
}

/** Search words: lower-cased, de-duplicated, at most 6 words of at most 40 characters. */
export function buildSearchTerms(query: string): string[] {
  return unique(
    query
      .toLowerCase()
      .split(/\s+/)
      .map((term) => term.slice(0, 40))
      .filter((term) => term.length > 0),
  ).slice(0, 6);
}

/** Escape `\`, `%` and `_` so user text is matched literally inside an SQL `ILIKE` pattern. */
export function escapeLike(term: string): string {
  return term.replace(/[\\%_]/g, "\\$&");
}
