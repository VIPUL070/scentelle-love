import { describe, expect, it } from "vitest";

import { siteConfig } from "@/lib/config";
import {
  imagesForVariant,
  pickDefaultVariant,
  stockLevel,
  summariseRatings,
  toCartItemInput,
  toProductCardData,
  toProductDetailData,
  type ProductDetailVariant,
  type ProductForDetail,
} from "@/lib/products";

import { product, variant } from "../helpers/fixtures";

describe("toProductCardData", () => {
  it("shows the cheapest variant that is in stock", () => {
    const card = toProductCardData(
      product({
        variants: [
          variant({ id: "cheap-soldout", priceInCents: 10000, inventoryCount: 0 }),
          variant({ id: "mid", priceInCents: 20000, inventoryCount: 3 }),
          variant({ id: "big", priceInCents: 30000, inventoryCount: 3 }),
        ],
      }),
    );
    expect(card.priceInCents).toBe(20000);
    expect(card.defaultVariant?.id).toBe("mid");
    expect(card.inStock).toBe(true);
  });

  it("falls back to the cheapest variant when everything is sold out", () => {
    const card = toProductCardData(
      product({ variants: [variant({ priceInCents: 30000, inventoryCount: 0 }), variant({ priceInCents: 10000, inventoryCount: 0 })] }),
    );
    expect(card.priceInCents).toBe(10000);
    expect(card.inStock).toBe(false);
    expect(card.totalStock).toBe(0);
  });

  it("flags a price range only when purchasable variants differ in price", () => {
    expect(toProductCardData(product({ variants: [variant({ priceInCents: 100 }), variant({ priceInCents: 100 })] })).hasPriceRange).toBe(false);
    expect(toProductCardData(product({ variants: [variant({ priceInCents: 100 }), variant({ priceInCents: 200 })] })).hasPriceRange).toBe(true);
  });

  it("shows a compare-at price only when it is genuinely higher", () => {
    expect(toProductCardData(product({ variants: [variant({ priceInCents: 100, compareAtPrice: 150 })] })).compareAtPrice).toBe(150);
    expect(toProductCardData(product({ variants: [variant({ priceInCents: 100, compareAtPrice: 100 })] })).compareAtPrice).toBeNull();
    expect(toProductCardData(product({ variants: [variant({ priceInCents: 100, compareAtPrice: 50 })] })).compareAtPrice).toBeNull();
  });

  it("collects at most two distinct images, the shown variant's first", () => {
    const card = toProductCardData(
      product({
        variants: [
          variant({ priceInCents: 100, images: ["/a.jpg", "/b.jpg", "/c.jpg"] }),
          variant({ priceInCents: 200, images: ["/a.jpg", "/d.jpg"] }),
        ],
      }),
    );
    expect(card.images).toEqual(["/a.jpg", "/b.jpg"]);
  });

  it("has no images and no default variant for a product without variants", () => {
    const card = toProductCardData(product({ variants: [] }));
    expect(card.images).toEqual([]);
    expect(card.defaultVariant).toBeNull();
    expect(card.priceInCents).toBe(0);
    expect(card.inStock).toBe(false);
  });

  it("marks low stock only between 1 and the threshold", () => {
    const at = (units: number) => toProductCardData(product({ variants: [variant({ inventoryCount: units })] }));
    expect(at(0).lowStock).toBe(false);
    expect(at(1).lowStock).toBe(true);
    expect(at(siteConfig.lowStockThreshold - 1).lowStock).toBe(true);
    expect(at(siteConfig.lowStockThreshold).lowStock).toBe(false);
  });

  it("rounds the rating to one decimal and hides it when there are no reviews", () => {
    expect(toProductCardData(product(), { average: 4.46, count: 12 }).rating).toEqual({ average: 4.5, count: 12 });
    expect(toProductCardData(product(), { average: 0, count: 0 }).rating).toBeNull();
    expect(toProductCardData(product(), null).rating).toBeNull();
  });
});

describe("toCartItemInput", () => {
  it("copies what the cart needs from the product and the variant", () => {
    const item = toCartItemInput(
      { id: "p1", slug: "rose-oudh-jar-candle", title: "Rose Oudh Jar Candle" },
      { id: "v1", title: "Small", sku: "ROJ-S", priceInCents: 15900, compareAtPrice: null, inventoryCount: 4, image: "/a.jpg" },
    );
    expect(item).toEqual({
      variantId: "v1",
      productId: "p1",
      productSlug: "rose-oudh-jar-candle",
      productTitle: "Rose Oudh Jar Candle",
      variantTitle: "Small",
      sku: "ROJ-S",
      image: "/a.jpg",
      priceInCents: 15900,
      compareAtPrice: null,
      inventoryCount: 4,
    });
  });
});

describe("stockLevel", () => {
  it("is out at 0 or below, low under the threshold, in otherwise", () => {
    expect(stockLevel(-3)).toBe("out");
    expect(stockLevel(0)).toBe("out");
    expect(stockLevel(1)).toBe("low");
    expect(stockLevel(siteConfig.lowStockThreshold - 1)).toBe("low");
    expect(stockLevel(siteConfig.lowStockThreshold)).toBe("in");
  });
});

function detailProduct(variants: ProductForDetail["variants"]): ProductForDetail {
  return {
    id: "p1",
    slug: "slug",
    title: "Title",
    shortDesc: null,
    description: "A long enough description.",
    category: { name: "Jar candles", slug: "jar-candles" },
    scentFamilies: ["WOODY"],
    burnTime: "",
    waxType: "Soy wax",
    wickType: "",
    topNotes: [],
    heartNotes: [],
    baseNotes: [],
    variants,
  };
}

describe("toProductDetailData", () => {
  it("sorts variants cheapest first and clamps negative stock to zero", () => {
    const detail = toProductDetailData(
      detailProduct([variant({ id: "big", priceInCents: 24900 }), variant({ id: "small", priceInCents: 15900, inventoryCount: -2 })]),
    );
    expect(detail.variants.map((v) => v.id)).toEqual(["small", "big"]);
    expect(detail.variants[0]?.inventoryCount).toBe(0);
  });

  it("drops a compare-at price that is not higher than the price", () => {
    const detail = toProductDetailData(
      detailProduct([variant({ priceInCents: 100, compareAtPrice: 100 }), variant({ priceInCents: 200, compareAtPrice: 300 })]),
    );
    expect(detail.variants.map((v) => v.compareAtPrice)).toEqual([null, 300]);
  });

  it("copies arrays so the result cannot change the input", () => {
    const input = detailProduct([variant({ images: ["/a.jpg"] })]);
    const detail = toProductDetailData(input);
    detail.variants[0]?.images.push("/mutated.jpg");
    expect(input.variants[0]?.images).toEqual(["/a.jpg"]);
  });
});

describe("pickDefaultVariant and imagesForVariant", () => {
  it("picks the first in-stock variant, else the first", () => {
    expect(pickDefaultVariant([{ inventoryCount: 0, n: 1 }, { inventoryCount: 2, n: 2 }])?.n).toBe(2);
    expect(pickDefaultVariant([{ inventoryCount: 0, n: 1 }, { inventoryCount: 0, n: 2 }])?.n).toBe(1);
    expect(pickDefaultVariant([])).toBeUndefined();
  });

  const variants: ProductDetailVariant[] = [
    { id: "a", title: "A", sku: "A", priceInCents: 1, compareAtPrice: null, inventoryCount: 1, images: [] },
    { id: "b", title: "B", sku: "B", priceInCents: 2, compareAtPrice: null, inventoryCount: 1, images: ["/b.jpg"] },
  ];

  it("falls back to another variant's photos so the gallery is not empty by accident", () => {
    expect(imagesForVariant(variants, "b")).toEqual(["/b.jpg"]);
    expect(imagesForVariant(variants, "a")).toEqual(["/b.jpg"]);
    expect(imagesForVariant(variants, "missing")).toEqual(["/b.jpg"]);
    expect(imagesForVariant([], "a")).toEqual([]);
  });
});

describe("summariseRatings", () => {
  it("averages and counts the distribution", () => {
    const summary = summariseRatings([
      { rating: 5, count: 3 },
      { rating: 4, count: 1 },
    ]);
    expect(summary.count).toBe(4);
    expect(summary.average).toBe(4.8);
    expect(summary.distribution).toEqual({ 1: 0, 2: 0, 3: 0, 4: 1, 5: 3 });
  });

  it("ignores impossible ratings and handles no reviews", () => {
    expect(summariseRatings([{ rating: 0, count: 5 }, { rating: 6, count: 5 }, { rating: 3.5, count: 5 }])).toMatchObject({ count: 0, average: 0 });
    expect(summariseRatings([])).toMatchObject({ count: 0, average: 0 });
  });
});
