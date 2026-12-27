import type { ProductForCard, ProductVariantForCard } from "@/lib/products";

let counter = 0;

export function variant(overrides: Partial<ProductVariantForCard> = {}): ProductVariantForCard {
  counter += 1;
  return {
    id: `var_${counter}`,
    title: `Size ${counter}`,
    sku: `SKU-${counter}`,
    priceInCents: 19900,
    compareAtPrice: null,
    inventoryCount: 10,
    images: [],
    ...overrides,
  };
}

export function product(overrides: Partial<ProductForCard> = {}): ProductForCard {
  counter += 1;
  return {
    id: `prod_${counter}`,
    slug: `product-${counter}`,
    title: `Product ${counter}`,
    shortDesc: null,
    category: { name: "Jar candles" },
    scentFamilies: [],
    topNotes: [],
    variants: [variant()],
    ...overrides,
  };
}
