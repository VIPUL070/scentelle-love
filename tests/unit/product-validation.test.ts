import { describe, expect, it } from "vitest";

import { categorySchema, productSchema, variantSchema, type ProductFormInput } from "@/lib/validations/product";

const variant = {
  title: "Small · 147 g",
  sku: "woj-s",
  priceInCents: 15900,
  inventoryCount: 10,
  images: ["/products/white-oudh-jar-candle/1.jpg"],
};

const product: ProductFormInput = {
  title: "White Oudh Jar Candle",
  slug: "white-oudh-jar-candle",
  description: "Woody, elegant and luxurious: a rich blend of oudh and soft florals.",
  categoryId: "cat_1",
  isFeatured: false,
  isArchived: false,
  scentFamilies: ["WOODY", "FLORAL"],
  burnTime: "",
  waxType: "Soy wax",
  wickType: "",
  topNotes: [],
  heartNotes: [],
  baseNotes: [],
  variants: [variant],
};

describe("variantSchema", () => {
  it("upper-cases the SKU and turns a missing compare-at price into null", () => {
    const parsed = variantSchema.parse(variant);
    expect(parsed.sku).toBe("WOJ-S");
    expect(parsed.compareAtPrice).toBeNull();
  });

  it("requires a compare-at price above the selling price", () => {
    expect(variantSchema.safeParse({ ...variant, compareAtPrice: 15900 }).success).toBe(false);
    expect(variantSchema.safeParse({ ...variant, compareAtPrice: 12000 }).success).toBe(false);
    expect(variantSchema.safeParse({ ...variant, compareAtPrice: 19900 }).success).toBe(true);
  });

  it("guards against price typos, fractions of a paisa and negative stock", () => {
    expect(variantSchema.safeParse({ ...variant, priceInCents: 0 }).success).toBe(false);
    expect(variantSchema.safeParse({ ...variant, priceInCents: 10_000_001 }).success).toBe(false);
    expect(variantSchema.safeParse({ ...variant, priceInCents: 159.5 }).success).toBe(false);
    expect(variantSchema.safeParse({ ...variant, priceInCents: Number.NaN }).success).toBe(false);
    expect(variantSchema.safeParse({ ...variant, inventoryCount: -1 }).success).toBe(false);
    expect(variantSchema.safeParse({ ...variant, inventoryCount: 0 }).success).toBe(true);
  });

  it("needs one to eight images, each a URL or a site path", () => {
    expect(variantSchema.safeParse({ ...variant, images: [] }).success).toBe(false);
    expect(variantSchema.safeParse({ ...variant, images: Array.from({ length: 9 }, (_, i) => `/p/${i}.jpg`) }).success).toBe(false);
    expect(variantSchema.safeParse({ ...variant, images: ["javascript:alert(1)"] }).success).toBe(false);
    expect(variantSchema.safeParse({ ...variant, images: ["https://utfs.io/f/a.jpg"] }).success).toBe(true);
  });

  it("rejects a malformed SKU", () => {
    expect(variantSchema.safeParse({ ...variant, sku: "a" }).success).toBe(false);
    expect(variantSchema.safeParse({ ...variant, sku: "has space" }).success).toBe(false);
  });
});

describe("productSchema", () => {
  it("accepts a product with blank burn time and wick (both are optional)", () => {
    expect(productSchema.safeParse(product).success).toBe(true);
  });

  it("still requires the wax type", () => {
    expect(productSchema.safeParse({ ...product, waxType: "  " }).success).toBe(false);
  });

  it("rejects duplicate SKUs and duplicate variant names, pointing at the second one", () => {
    const second = { ...variant, title: "Medium", sku: "WOJ-S" };
    const skuResult = productSchema.safeParse({ ...product, variants: [variant, second] });
    expect(skuResult.success).toBe(false);
    if (!skuResult.success) expect(skuResult.error.issues[0]?.path).toEqual(["variants", 1, "sku"]);

    const titleResult = productSchema.safeParse({ ...product, variants: [variant, { ...variant, sku: "WOJ-M", title: "SMALL · 147 G" }] });
    expect(titleResult.success).toBe(false);
  });

  it("needs a description of at least a couple of sentences", () => {
    expect(productSchema.safeParse({ ...product, description: "Too short" }).success).toBe(false);
  });

  it("limits variants to 1-12", () => {
    expect(productSchema.safeParse({ ...product, variants: [] }).success).toBe(false);
    const many = Array.from({ length: 13 }, (_, i) => ({ ...variant, title: `V${i}`, sku: `SKU-${i}` }));
    expect(productSchema.safeParse({ ...product, variants: many }).success).toBe(false);
  });

  it("de-duplicates notes ignoring case, and allows at most eight per layer", () => {
    expect(productSchema.parse({ ...product, topNotes: ["Rose", "rose", "Oudh"] }).topNotes).toEqual(["Rose", "Oudh"]);
    expect(productSchema.safeParse({ ...product, topNotes: Array.from({ length: 9 }, (_, i) => `n${i}`) }).success).toBe(false);
    expect(productSchema.safeParse({ ...product, topNotes: [""] }).success).toBe(false);
  });

  it("only accepts known scent families", () => {
    expect(productSchema.safeParse({ ...product, scentFamilies: ["CITRUS"] }).success).toBe(false);
    expect(productSchema.safeParse({ ...product, scentFamilies: ["FRESH", "SWEET_FRUITY"] }).success).toBe(true);
  });

  it("turns a blank short description into undefined", () => {
    expect(productSchema.parse({ ...product, shortDesc: "  " }).shortDesc).toBeUndefined();
  });
});

describe("categorySchema", () => {
  it("accepts a category and maps a blank image to undefined", () => {
    expect(categorySchema.parse({ name: "Jar candles", slug: "jar-candles", imageUrl: "" }).imageUrl).toBeUndefined();
  });

  it("rejects a bad image URL or slug", () => {
    expect(categorySchema.safeParse({ name: "Jar candles", slug: "jar-candles", imageUrl: "not a url" }).success).toBe(false);
    expect(categorySchema.safeParse({ name: "Jar candles", slug: "Jar Candles" }).success).toBe(false);
  });
});
