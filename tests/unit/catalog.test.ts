import { describe, expect, it } from "vitest";

import {
  activeFilterCount,
  buildSearchTerms,
  catalogHref,
  EMPTY_FILTERS,
  escapeLike,
  filtersToParams,
  hasActiveFilters,
  isFilteredView,
  PAGE_SIZE,
  paginate,
  parseCatalogParams,
  searchParamsToRaw,
  sortEntries,
  type CatalogEntry,
  type CatalogFilters,
} from "@/lib/catalog";
import type { ProductCardData } from "@/lib/products";

describe("parseCatalogParams", () => {
  it("returns the defaults for an empty query", () => {
    expect(parseCatalogParams({})).toEqual(EMPTY_FILTERS);
  });

  it("reads scent families from repeated and comma-separated params, drops unknown ones and duplicates", () => {
    const filters = parseCatalogParams({ scent: ["woody", "FLORAL,woody", "nonsense"] });
    expect(filters.scents).toEqual(["WOODY", "FLORAL"]);
  });

  it("accepts every real scent slug", () => {
    expect(parseCatalogParams({ scent: "fresh,sweet-fruity" }).scents).toEqual(["FRESH", "SWEET_FRUITY"]);
  });

  it("only accepts a well-formed category slug", () => {
    expect(parseCatalogParams({ category: "Jar-Candles" }).category).toBe("jar-candles");
    expect(parseCatalogParams({ category: "x; DROP TABLE" }).category).toBeNull();
    expect(parseCatalogParams({ category: "" }).category).toBeNull();
  });

  it("converts rupees to paise and swaps a reversed range", () => {
    const filters = parseCatalogParams({ min: "2000", max: "500" });
    expect(filters.minPriceInCents).toBe(50000);
    expect(filters.maxPriceInCents).toBe(200000);
    expect(parseCatalogParams({ min: "199.99" }).minPriceInCents).toBe(19999);
  });

  it("ignores prices that are not sensible numbers", () => {
    expect(parseCatalogParams({ min: "abc", max: "-5" })).toMatchObject({ minPriceInCents: null, maxPriceInCents: null });
    expect(parseCatalogParams({ min: "99999999999" }).minPriceInCents).toBeNull();
    expect(parseCatalogParams({ min: " " }).minPriceInCents).toBeNull();
  });

  it("falls back to the default sort for an unknown value", () => {
    expect(parseCatalogParams({ sort: "price-asc" }).sort).toBe("price-asc");
    expect(parseCatalogParams({ sort: "hacker" }).sort).toBe("featured");
  });

  it("keeps the page between 1 and 1000", () => {
    expect(parseCatalogParams({ page: "3" }).page).toBe(3);
    expect(parseCatalogParams({ page: "0" }).page).toBe(1);
    expect(parseCatalogParams({ page: "-4" }).page).toBe(1);
    expect(parseCatalogParams({ page: "abc" }).page).toBe(1);
    expect(parseCatalogParams({ page: "5000" }).page).toBe(1000);
  });

  it("tidies the search text: trims, collapses spaces, caps the length", () => {
    expect(parseCatalogParams({ q: "  white   oudh " }).q).toBe("white oudh");
    expect(parseCatalogParams({ q: "x".repeat(500) }).q).toHaveLength(100);
  });

  it("reads the in-stock flag only from instock=1", () => {
    expect(parseCatalogParams({ instock: "1" }).inStock).toBe(true);
    expect(parseCatalogParams({ instock: "true" }).inStock).toBe(false);
  });

  it("limits and cleans the wax filter", () => {
    const filters = parseCatalogParams({ wax: [" Soy wax ", "Soy wax", "", "x".repeat(200)] });
    expect(filters.waxes).toEqual(["Soy wax"]);
  });
});

describe("filtersToParams and catalogHref", () => {
  it("writes nothing for the default state, so the shop URL stays clean", () => {
    expect(filtersToParams(EMPTY_FILTERS).toString()).toBe("");
    expect(catalogHref(EMPTY_FILTERS)).toBe("/shop");
  });

  it("round-trips: parse(filtersToParams(f)) equals f", () => {
    const filters: CatalogFilters = {
      q: "oudh",
      scents: ["WOODY", "SWEET_FRUITY"],
      waxes: ["Soy wax"],
      category: "jar-candles",
      minPriceInCents: 19900,
      maxPriceInCents: 49900,
      inStock: true,
      sort: "price-desc",
      page: 3,
    };
    const params = filtersToParams(filters);
    expect(parseCatalogParams(searchParamsToRaw(params))).toEqual(filters);
  });

  it("resets to page 1 when a filter changes, but keeps an explicitly requested page", () => {
    const onPageThree: CatalogFilters = { ...EMPTY_FILTERS, page: 3 };
    expect(catalogHref(onPageThree, { inStock: true })).toBe("/shop?instock=1");
    expect(catalogHref(onPageThree, { page: 4 })).toBe("/shop?page=4");
  });
});

describe("filter state helpers", () => {
  it("counts sidebar filters (a price range counts once; search text and sort do not count)", () => {
    expect(activeFilterCount(EMPTY_FILTERS)).toBe(0);
    expect(
      activeFilterCount({ ...EMPTY_FILTERS, scents: ["WOODY", "FLORAL"], category: "x", minPriceInCents: 1, maxPriceInCents: 2, inStock: true, q: "a", sort: "newest" }),
    ).toBe(5);
  });

  it("knows when the view is filtered (search engines should skip those URLs)", () => {
    expect(hasActiveFilters(EMPTY_FILTERS)).toBe(false);
    expect(hasActiveFilters({ ...EMPTY_FILTERS, q: "a" })).toBe(true);
    expect(isFilteredView(EMPTY_FILTERS)).toBe(false);
    expect(isFilteredView({ ...EMPTY_FILTERS, sort: "newest" })).toBe(true);
    expect(isFilteredView({ ...EMPTY_FILTERS, page: 2 })).toBe(true);
  });
});

function entry(id: string, overrides: { price?: number; inStock?: boolean; featured?: boolean; created?: string } = {}): CatalogEntry {
  const card = {
    id,
    title: id,
    priceInCents: overrides.price ?? 10000,
    inStock: overrides.inStock ?? true,
  } as ProductCardData;
  return { card, isFeatured: overrides.featured ?? false, createdAt: new Date(overrides.created ?? "2026-01-01T00:00:00Z") };
}

describe("sortEntries", () => {
  it("always sinks sold-out products to the bottom, whatever the sort", () => {
    const entries = [entry("soldout", { inStock: false, price: 1 }), entry("a", { price: 500 }), entry("b", { price: 100 })];
    expect(sortEntries(entries, "price-asc").map((e) => e.card.id)).toEqual(["b", "a", "soldout"]);
    expect(sortEntries(entries, "price-desc").map((e) => e.card.id)).toEqual(["a", "b", "soldout"]);
  });

  it("puts featured products first for the default sort", () => {
    const entries = [entry("plain"), entry("star", { featured: true })];
    expect(sortEntries(entries, "featured").map((e) => e.card.id)).toEqual(["star", "plain"]);
  });

  it("orders ties by newest first, then by title", () => {
    const entries = [
      entry("old", { created: "2026-01-01T00:00:00Z" }),
      entry("new", { created: "2026-06-01T00:00:00Z" }),
      entry("alpha", { created: "2026-06-01T00:00:00Z" }),
    ];
    expect(sortEntries(entries, "newest").map((e) => e.card.id)).toEqual(["alpha", "new", "old"]);
  });

  it("does not modify the array it is given", () => {
    const entries = [entry("b", { price: 2 }), entry("a", { price: 1 })];
    sortEntries(entries, "price-asc");
    expect(entries.map((e) => e.card.id)).toEqual(["b", "a"]);
  });
});

describe("paginate", () => {
  const items = Array.from({ length: 30 }, (_, index) => index + 1);

  it("slices a page and reports the totals", () => {
    const page = paginate(items, 2);
    expect(page.items).toHaveLength(PAGE_SIZE);
    expect(page.items[0]).toBe(PAGE_SIZE + 1);
    expect(page).toMatchObject({ page: 2, pageCount: Math.ceil(30 / PAGE_SIZE), total: 30 });
  });

  it("clamps an out-of-range page to the nearest real one", () => {
    expect(paginate(items, 999).page).toBe(Math.ceil(30 / PAGE_SIZE));
    expect(paginate(items, 0).page).toBe(1);
  });

  it("handles an empty list and an exact multiple of the page size", () => {
    expect(paginate([], 1)).toEqual({ items: [], page: 1, pageCount: 1, total: 0 });
    expect(paginate(Array.from({ length: PAGE_SIZE * 2 }, (_, i) => i), 1).pageCount).toBe(2);
  });
});

describe("search helpers", () => {
  it("builds lower-case, de-duplicated search terms (max 6, max 40 characters each)", () => {
    expect(buildSearchTerms("  Rose ROSE  oudh ")).toEqual(["rose", "oudh"]);
    expect(buildSearchTerms("a b c d e f g h")).toHaveLength(6);
    expect(buildSearchTerms("x".repeat(100))[0]).toHaveLength(40);
    expect(buildSearchTerms("   ")).toEqual([]);
  });

  it("escapes LIKE wildcards so user text is matched literally", () => {
    expect(escapeLike("100%_off\\")).toBe("100\\%\\_off\\\\");
    expect(escapeLike("plain")).toBe("plain");
  });
});
