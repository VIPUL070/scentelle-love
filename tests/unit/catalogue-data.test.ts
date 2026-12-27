import { existsSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { categories, items } from "../../prisma/catalogue-data";
import { SCENT_FAMILIES } from "@/lib/scent";
import { productSchema, variantSchema } from "@/lib/validations/product";

const slugs = items.map((item) => item.slug);
const skus = items.flatMap((item) => item.sizes.map((size) => `${item.skuPrefix}-${size.code}`));

describe("the Scentelle Love catalogue (prisma/catalogue-data.ts)", () => {
  it("has the 14 products and 29 sizes", () => {
    expect(items).toHaveLength(14);
    expect(skus).toHaveLength(29);
  });

  it("uses a unique slug per product and a unique SKU per size", () => {
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(new Set(skus).size).toBe(skus.length);
  });

  it("puts every product in a category that exists", () => {
    const known = new Set(categories.map((category) => category.slug));
    for (const item of items) expect(known.has(item.category)).toBe(true);
    for (const category of categories) expect(items.some((item) => item.category === category.slug)).toBe(true);
  });

  it("has a photo folder ready for every product (public/products/<slug>)", () => {
    for (const slug of slugs) {
      expect(existsSync(path.join(process.cwd(), "public", "products", slug))).toBe(true);
    }
  });

  it("gives every product at least one valid scent family", () => {
    for (const item of items) {
      expect(item.families.length).toBeGreaterThan(0);
      for (const family of item.families) expect(SCENT_FAMILIES).toContain(family);
      expect(new Set(item.families).size).toBe(item.families.length);
    }
  });

  it("covers every scent family on the home page with at least one product", () => {
    for (const family of SCENT_FAMILIES) expect(items.some((item) => item.families.includes(family))).toBe(true);
  });

  it("prices every size as a positive whole number of rupees, within the customer-facing range", () => {
    for (const item of items) {
      for (const size of item.sizes) {
        expect(Number.isInteger(size.rupees)).toBe(true);
        expect(size.rupees).toBeGreaterThan(0);
        expect(size.rupees).toBeLessThan(5000);
      }
    }
  });

  it("makes larger sizes cost more than smaller ones within a product", () => {
    for (const item of items) {
      const prices = item.sizes.map((size) => size.rupees);
      expect([...prices].sort((a, b) => a - b)).toEqual(prices);
    }
  });

  it("marks exactly four best sellers for the home page", () => {
    expect(items.filter((item) => item.featured).map((item) => item.slug).sort()).toEqual([
      "brown-bow-teddy-candle",
      "hibiscus-charm-jar-candle",
      "red-bow-teddy-candle",
      "red-butterfly-charm-jar-candle",
    ]);
  });

  it("names the fragrance in every description, so search and the page text agree", () => {
    // The butterfly set came with no fragrance in its product details, so it is the one exception.
    for (const item of items.filter((entry) => entry.slug !== "butterfly-soy-candles-set-of-2")) {
      expect(item.description, item.slug).toContain("Fragrance");
    }
  });

  it("passes the same validation the admin form uses, so every product can be edited and saved there", () => {
    for (const item of items) {
      const result = productSchema.safeParse({
        title: item.title,
        slug: item.slug,
        description: item.description,
        shortDesc: item.shortDesc,
        categoryId: "category-id",
        isFeatured: item.featured ?? false,
        isArchived: false,
        scentFamilies: item.families,
        burnTime: item.burnTime ?? "",
        waxType: "Soy wax",
        wickType: item.wick ?? "",
        topNotes: [],
        heartNotes: [],
        baseNotes: [],
        variants: item.sizes.map((size) => ({
          title: size.title,
          sku: `${item.skuPrefix}-${size.code}`,
          priceInCents: size.rupees * 100,
          inventoryCount: 10,
          images: ["/products/placeholder.jpg"],
        })),
      });
      expect(result.success, `${item.slug}: ${JSON.stringify(result.success ? "" : result.error.issues)}`).toBe(true);
    }
  });

  it("keeps size names within the variant limit", () => {
    for (const item of items) {
      for (const size of item.sizes) {
        const result = variantSchema.safeParse({ title: size.title, sku: "SKU-1", priceInCents: size.rupees * 100, inventoryCount: 10, images: ["/products/a.jpg"] });
        expect(result.success, `${item.slug}: ${size.title}`).toBe(true);
      }
    }
  });
});
