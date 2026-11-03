import type { CartItemInput } from "@/hooks/use-cart";
import { siteConfig } from "@/lib/config";
import type { ScentFamilyValue } from "@/lib/scent";

/**
 * Plain, serializable shapes for storefront product tiles, and the mapper that builds them from
 * database rows. Structural input types keep this file free of Prisma imports, so it is usable
 * from server components, client components and plain-Node tests alike.
 */

export interface ProductVariantForCard {
  id: string;
  title: string;
  sku: string;
  priceInCents: number;
  compareAtPrice: number | null;
  inventoryCount: number;
  images: readonly string[];
}

export interface ProductForCard {
  id: string;
  slug: string;
  title: string;
  shortDesc: string | null;
  category?: { name: string } | null;
  scentFamilies: readonly ScentFamilyValue[];
  topNotes: readonly string[];
  variants: readonly ProductVariantForCard[];
}

export interface RatingSummary {
  average: number;
  count: number;
}

export interface CardVariant {
  id: string;
  title: string;
  sku: string;
  priceInCents: number;
  compareAtPrice: number | null;
  inventoryCount: number;
  image: string | null;
}

export interface ProductCardData {
  id: string;
  slug: string;
  title: string;
  shortDesc: string | null;
  categoryName: string | null;
  scentFamilies: ScentFamilyValue[];
  topNotes: string[];
  /** Up to two distinct images: the second one cross-fades in on hover. */
  images: string[];
  /** Price shown on the tile: the cheapest purchasable variant. */
  priceInCents: number;
  /** Strike-through price of that variant, only when it is genuinely higher. */
  compareAtPrice: number | null;
  /** True when other purchasable variants cost a different amount → render "From ₹X". */
  hasPriceRange: boolean;
  inStock: boolean;
  totalStock: number;
  lowStock: boolean;
  variantCount: number;
  /** Variant used by "Add to cart" on the tile (null only if the product has no variants). */
  defaultVariant: CardVariant | null;
  rating: RatingSummary | null;
}

export function toProductCardData(product: ProductForCard, rating?: RatingSummary | null): ProductCardData {
  // Cheapest first; Array.prototype.sort is stable so equal prices keep their database order.
  const byPrice = [...product.variants].sort((a, b) => a.priceInCents - b.priceInCents);
  const purchasable = byPrice.filter((variant) => variant.inventoryCount > 0);
  const shown = purchasable.length > 0 ? purchasable : byPrice;
  const chosen = shown[0] ?? null;

  const seen = new Set<string>();
  const images: string[] = [];
  const ordered = chosen ? [chosen, ...byPrice.filter((variant) => variant.id !== chosen.id)] : byPrice;
  for (const variant of ordered) {
    for (const url of variant.images) {
      if (!seen.has(url)) {
        seen.add(url);
        images.push(url);
      }
    }
  }

  const totalStock = product.variants.reduce((sum, variant) => sum + Math.max(0, variant.inventoryCount), 0);
  const priceInCents = chosen?.priceInCents ?? 0;
  const compareAt = chosen?.compareAtPrice ?? null;

  return {
    id: product.id,
    slug: product.slug,
    title: product.title,
    shortDesc: product.shortDesc,
    categoryName: product.category?.name ?? null,
    scentFamilies: [...product.scentFamilies],
    topNotes: [...product.topNotes],
    images: images.slice(0, 2),
    priceInCents,
    compareAtPrice: compareAt !== null && compareAt > priceInCents ? compareAt : null,
    hasPriceRange: new Set(shown.map((variant) => variant.priceInCents)).size > 1,
    inStock: totalStock > 0,
    totalStock,
    lowStock: totalStock > 0 && totalStock < siteConfig.lowStockThreshold,
    variantCount: product.variants.length,
    defaultVariant: chosen
      ? {
          id: chosen.id,
          title: chosen.title,
          sku: chosen.sku,
          priceInCents: chosen.priceInCents,
          compareAtPrice: chosen.compareAtPrice,
          inventoryCount: chosen.inventoryCount,
          image: chosen.images[0] ?? null,
        }
      : null,
    rating:
      rating && rating.count > 0 ? { average: Math.round(rating.average * 10) / 10, count: rating.count } : null,
  };
}

/** Build the cart payload for a variant (shared by product tiles and the product page). */
export function toCartItemInput(
  product: Pick<ProductCardData, "id" | "slug" | "title">,
  variant: CardVariant,
): CartItemInput {
  return {
    variantId: variant.id,
    productId: product.id,
    productSlug: product.slug,
    productTitle: product.title,
    variantTitle: variant.title,
    sku: variant.sku,
    image: variant.image,
    priceInCents: variant.priceInCents,
    compareAtPrice: variant.compareAtPrice,
    inventoryCount: variant.inventoryCount,
  };
}

/* ──────────────────────────────────────────────────────────────────────────
 * Product detail page
 * ────────────────────────────────────────────────────────────────────────── */

export type StockLevel = "out" | "low" | "in";

export function stockLevel(inventoryCount: number): StockLevel {
  if (inventoryCount <= 0) return "out";
  return inventoryCount < siteConfig.lowStockThreshold ? "low" : "in";
}

export interface ProductForDetail {
  id: string;
  slug: string;
  title: string;
  shortDesc: string | null;
  description: string;
  category: { name: string; slug: string };
  scentFamilies: readonly ScentFamilyValue[];
  burnTime: string;
  waxType: string;
  wickType: string;
  topNotes: readonly string[];
  heartNotes: readonly string[];
  baseNotes: readonly string[];
  variants: readonly ProductVariantForCard[];
}

export interface ProductDetailVariant {
  id: string;
  title: string;
  sku: string;
  priceInCents: number;
  compareAtPrice: number | null;
  inventoryCount: number;
  images: string[];
}

export interface ProductDetailData {
  id: string;
  slug: string;
  title: string;
  shortDesc: string | null;
  description: string;
  categoryName: string;
  categorySlug: string;
  scentFamilies: ScentFamilyValue[];
  burnTime: string;
  waxType: string;
  wickType: string;
  topNotes: string[];
  heartNotes: string[];
  baseNotes: string[];
  /** Cheapest first. */
  variants: ProductDetailVariant[];
  rating: RatingSummary | null;
}

export function toProductDetailData(product: ProductForDetail, rating?: RatingSummary | null): ProductDetailData {
  return {
    id: product.id,
    slug: product.slug,
    title: product.title,
    shortDesc: product.shortDesc,
    description: product.description,
    categoryName: product.category.name,
    categorySlug: product.category.slug,
    scentFamilies: [...product.scentFamilies],
    burnTime: product.burnTime,
    waxType: product.waxType,
    wickType: product.wickType,
    topNotes: [...product.topNotes],
    heartNotes: [...product.heartNotes],
    baseNotes: [...product.baseNotes],
    variants: [...product.variants]
      .sort((a, b) => a.priceInCents - b.priceInCents)
      .map((variant) => ({
        id: variant.id,
        title: variant.title,
        sku: variant.sku,
        priceInCents: variant.priceInCents,
        compareAtPrice:
          variant.compareAtPrice !== null && variant.compareAtPrice > variant.priceInCents ? variant.compareAtPrice : null,
        inventoryCount: Math.max(0, variant.inventoryCount),
        images: [...variant.images],
      })),
    rating:
      rating && rating.count > 0 ? { average: Math.round(rating.average * 10) / 10, count: rating.count } : null,
  };
}

/** The variant a visitor sees first: the cheapest one that is in stock, else the cheapest. */
export function pickDefaultVariant<T extends { inventoryCount: number }>(variants: readonly T[]): T | undefined {
  return variants.find((variant) => variant.inventoryCount > 0) ?? variants[0];
}

/** Images for a variant, falling back to any other variant's images, so the gallery is never empty by accident. */
export function imagesForVariant(variants: readonly ProductDetailVariant[], variantId: string): string[] {
  const own = variants.find((variant) => variant.id === variantId)?.images ?? [];
  if (own.length > 0) return own;
  return variants.find((variant) => variant.images.length > 0)?.images ?? [];
}

export interface ReviewData {
  id: string;
  authorName: string;
  rating: number;
  comment: string;
  /** ISO string (a Date can't cross the server → client boundary). */
  createdAt: string;
}

export interface ReviewSummary {
  average: number;
  count: number;
  /** Number of reviews per star rating. */
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
}

export function summariseRatings(counts: readonly { rating: number; count: number }[]): ReviewSummary {
  const distribution: ReviewSummary["distribution"] = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let total = 0;
  let sum = 0;
  for (const { rating, count } of counts) {
    if (rating >= 1 && rating <= 5 && Number.isInteger(rating)) {
      distribution[rating as 1 | 2 | 3 | 4 | 5] += count;
      total += count;
      sum += rating * count;
    }
  }
  return { average: total > 0 ? Math.round((sum / total) * 10) / 10 : 0, count: total, distribution };
}
