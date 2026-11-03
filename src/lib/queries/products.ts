import "server-only";

import { Prisma } from "@prisma/client";

import {
  PAGE_SIZE,
  buildSearchTerms,
  escapeLike,
  paginate,
  sortEntries,
  type CatalogEntry,
  type CatalogFilters,
} from "@/lib/catalog";
import { db } from "@/lib/db";
import {
  summariseRatings,
  toProductCardData,
  toProductDetailData,
  type ProductCardData,
  type ProductDetailData,
  type RatingSummary,
  type ReviewData,
  type ReviewSummary,
} from "@/lib/products";
import type { ScentFamilyValue } from "@/lib/scent";

/** Hard ceiling on rows pulled for one catalog view (an artisanal catalog is far smaller). */
const CATALOG_FETCH_LIMIT = 500;

/** Average rating + review count for a set of products, in one grouped query. */
export async function getRatingSummaries(productIds: readonly string[]): Promise<Map<string, RatingSummary>> {
  if (productIds.length === 0) return new Map();

  const groups = await db.review.groupBy({
    by: ["productId"],
    where: { productId: { in: [...productIds] } },
    _avg: { rating: true },
    _count: { _all: true },
  });

  return new Map(
    groups.map((group) => [group.productId, { average: group._avg.rating ?? 0, count: group._count._all }]),
  );
}

/**
 * Featured, non-archived products for the landing page's "Weekly best sellers" row.
 * Returns an empty list (and logs) if the database is unreachable, so the landing page still renders.
 */
export async function getFeaturedProducts(limit = 4): Promise<ProductCardData[]> {
  try {
    const products = await db.product.findMany({
      where: { isArchived: false, isFeatured: true },
      orderBy: { createdAt: "desc" },
      take: limit,
      include: {
        category: { select: { name: true } },
        variants: { orderBy: { priceInCents: "asc" } },
      },
    });

    const ratings = await getRatingSummaries(products.map((product) => product.id));
    return products.map((product) => toProductCardData(product, ratings.get(product.id)));
  } catch (error) {
    console.error("[getFeaturedProducts]", error);
    return [];
  }
}

/* ──────────────────────────────────────────────────────────────────────────
 * Catalog
 * ────────────────────────────────────────────────────────────────────────── */

/**
 * Free-text search across title, short description, description and all three note lists.
 * Every word must match somewhere (AND), case-insensitively. Notes are Postgres arrays, which
 * Prisma can't `contains`-search, hence the raw query; user text is always a bound parameter.
 */
async function searchProductIds(query: string): Promise<string[] | null> {
  const terms = buildSearchTerms(query);
  if (terms.length === 0) return null;

  const conditions = terms.map(
    (term) => Prisma.sql`concat_ws(' ',
      "title", "shortDesc", "description",
      array_to_string("topNotes", ' '), array_to_string("heartNotes", ' '), array_to_string("baseNotes", ' ')
    ) ILIKE ${`%${escapeLike(term)}%`}`,
  );

  const rows = await db.$queryRaw<{ id: string }[]>(
    Prisma.sql`SELECT "id" FROM "Product" WHERE "isArchived" = false AND ${Prisma.join(conditions, " AND ")} LIMIT 300`,
  );
  return rows.map((row) => row.id);
}

function buildProductWhere(filters: CatalogFilters, searchIds: string[] | null): Prisma.ProductWhereInput {
  const and: Prisma.ProductWhereInput[] = [{ isArchived: false }];

  if (searchIds) and.push({ id: { in: searchIds } });
  if (filters.scents.length > 0) and.push({ scentFamilies: { hasSome: filters.scents } });
  if (filters.waxes.length > 0) and.push({ waxType: { in: filters.waxes } });
  if (filters.category) and.push({ category: { slug: filters.category } });

  // Price and stock must be satisfied by the *same* variant ("a size that's in stock and in budget").
  const variantFilter: Prisma.ProductVariantWhereInput = {};
  if (filters.minPriceInCents !== null || filters.maxPriceInCents !== null) {
    variantFilter.priceInCents = {
      ...(filters.minPriceInCents !== null && { gte: filters.minPriceInCents }),
      ...(filters.maxPriceInCents !== null && { lte: filters.maxPriceInCents }),
    };
  }
  if (filters.inStock) variantFilter.inventoryCount = { gt: 0 };
  if (Object.keys(variantFilter).length > 0) and.push({ variants: { some: variantFilter } });

  return { AND: and };
}

export interface CatalogResult {
  products: ProductCardData[];
  total: number;
  page: number;
  pageCount: number;
}

/** One page of the shop for the given URL filters. Throws on database errors (→ error boundary). */
export async function getCatalog(filters: CatalogFilters): Promise<CatalogResult> {
  const searchIds = filters.q ? await searchProductIds(filters.q) : null;

  // Price sorting depends on each product's cheapest variant, which Prisma can't ORDER BY,
  // so we load the matching set and sort/paginate it in memory.
  const rows = await db.product.findMany({
    where: buildProductWhere(filters, searchIds),
    take: CATALOG_FETCH_LIMIT,
    include: {
      category: { select: { name: true } },
      variants: { orderBy: { priceInCents: "asc" } },
    },
  });

  const ratings = await getRatingSummaries(rows.map((row) => row.id));
  const entries: CatalogEntry[] = rows.map((row) => ({
    card: toProductCardData(row, ratings.get(row.id)),
    isFeatured: row.isFeatured,
    createdAt: row.createdAt,
  }));

  const pageOfEntries = paginate(sortEntries(entries, filters.sort), filters.page, PAGE_SIZE);
  return {
    products: pageOfEntries.items.map((entry) => entry.card),
    total: pageOfEntries.total,
    page: pageOfEntries.page,
    pageCount: pageOfEntries.pageCount,
  };
}

export interface CatalogFacets {
  waxTypes: string[];
  categories: { slug: string; name: string; count: number }[];
  /** Cheapest and dearest variant price across the live catalog (paise); 0 when empty. */
  priceMinInCents: number;
  priceMaxInCents: number;
}

/** Options for the filter sidebar, derived from what actually exists in the catalog. */
export async function getCatalogFacets(): Promise<CatalogFacets> {
  const [waxGroups, categories, prices] = await Promise.all([
    db.product.groupBy({ by: ["waxType"], where: { isArchived: false }, orderBy: { waxType: "asc" } }),
    db.category.findMany({
      orderBy: { name: "asc" },
      select: { slug: true, name: true, _count: { select: { products: { where: { isArchived: false } } } } },
    }),
    db.productVariant.aggregate({
      where: { product: { isArchived: false } },
      _min: { priceInCents: true },
      _max: { priceInCents: true },
    }),
  ]);

  return {
    waxTypes: waxGroups.map((group) => group.waxType),
    categories: categories
      .map((category) => ({ slug: category.slug, name: category.name, count: category._count.products }))
      .filter((category) => category.count > 0),
    priceMinInCents: prices._min.priceInCents ?? 0,
    priceMaxInCents: prices._max.priceInCents ?? 0,
  };
}

/* ──────────────────────────────────────────────────────────────────────────
 * Product detail
 * ────────────────────────────────────────────────────────────────────────── */

export async function getProductBySlug(slug: string): Promise<ProductDetailData | null> {
  const product = await db.product.findFirst({
    where: { slug, isArchived: false },
    include: {
      category: { select: { name: true, slug: true } },
      variants: { orderBy: { priceInCents: "asc" } },
    },
  });
  if (!product) return null;

  const ratings = await getRatingSummaries([product.id]);
  return toProductDetailData(product, ratings.get(product.id));
}

export async function getProductReviews(
  productId: string,
  limit = 20,
): Promise<{ summary: ReviewSummary; reviews: ReviewData[] }> {
  const [rows, groups] = await Promise.all([
    db.review.findMany({ where: { productId }, orderBy: { createdAt: "desc" }, take: limit }),
    db.review.groupBy({ by: ["rating"], where: { productId }, _count: { _all: true } }),
  ]);

  return {
    summary: summariseRatings(groups.map((group) => ({ rating: group.rating, count: group._count._all }))),
    reviews: rows.map((row) => ({
      id: row.id,
      authorName: row.authorName,
      rating: row.rating,
      comment: row.comment,
      createdAt: row.createdAt.toISOString(),
    })),
  };
}

/** Up to `limit` other products from the same category or sharing a scent family, best overlap first. */
export async function getRelatedProducts(
  product: Pick<ProductDetailData, "id" | "categorySlug" | "scentFamilies">,
  limit = 4,
): Promise<ProductCardData[]> {
  const matchAny: Prisma.ProductWhereInput[] = [{ category: { slug: product.categorySlug } }];
  if (product.scentFamilies.length > 0) matchAny.push({ scentFamilies: { hasSome: product.scentFamilies } });

  const rows = await db.product.findMany({
    where: { isArchived: false, id: { not: product.id }, OR: matchAny },
    take: 12,
    include: {
      category: { select: { name: true } },
      variants: { orderBy: { priceInCents: "asc" } },
    },
  });

  const overlap = (scents: readonly ScentFamilyValue[]) =>
    scents.filter((scent) => product.scentFamilies.includes(scent)).length;
  const ranked = rows
    .map((row) => ({ row, score: overlap(row.scentFamilies) }))
    .sort((a, b) => b.score - a.score || b.row.createdAt.getTime() - a.row.createdAt.getTime())
    .slice(0, limit);

  const ratings = await getRatingSummaries(ranked.map(({ row }) => row.id));
  return ranked.map(({ row }) => toProductCardData(row, ratings.get(row.id)));
}
