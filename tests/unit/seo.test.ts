import { describe, expect, it } from "vitest";

import { emailImageUrl } from "@/lib/email-utils";
import { breadcrumbJsonLd, organizationJsonLd, productJsonLd, serializeJsonLd } from "@/lib/seo";
import type { ProductDetailData, ProductDetailVariant } from "@/lib/products";

const BASE = "https://shop.example";

const variant = (id: string, price: number, stock: number, images: string[]): ProductDetailVariant => ({
  id,
  title: id,
  sku: id.toUpperCase(),
  priceInCents: price,
  compareAtPrice: null,
  inventoryCount: stock,
  images,
});

const detail = (overrides: Partial<ProductDetailData> = {}): ProductDetailData => ({
  id: "p1",
  slug: "amber-woods",
  title: "Amber Woods",
  shortDesc: null,
  description: "Warm and woody.",
  categoryName: "Jar candles",
  categorySlug: "jar-candles",
  scentFamilies: ["WOODY"],
  burnTime: "",
  waxType: "Soy wax",
  wickType: "",
  topNotes: [],
  heartNotes: [],
  baseNotes: [],
  variants: [variant("a", 149900, 0, ["/seed/a.svg"]), variant("b", 199900, 3, ["https://utfs.io/x.jpg", "/seed/a.svg"])],
  rating: { average: 4.5, count: 12 },
  ...overrides,
});

describe("productJsonLd", () => {
  it("describes a multi-size product as an AggregateOffer in rupees with absolute image URLs", () => {
    const json = productJsonLd(detail(), BASE) as Record<string, any>;
    expect(json["@type"]).toBe("Product");
    expect(json.offers["@type"]).toBe("AggregateOffer");
    expect(json.offers).toMatchObject({ lowPrice: "1499.00", highPrice: "1999.00", priceCurrency: "INR", offerCount: 2 });
    expect(json.offers.availability).toBe("https://schema.org/InStock");
    expect(json.image).toEqual(["https://shop.example/seed/a.svg", "https://utfs.io/x.jpg"]);
    expect(json.aggregateRating).toMatchObject({ ratingValue: 4.5, reviewCount: 12 });
  });

  it("describes a single-size product as a plain Offer, out of stock when empty", () => {
    const json = productJsonLd(detail({ rating: null, variants: [variant("a", 149900, 0, [])] }), BASE) as Record<string, any>;
    expect(json.offers["@type"]).toBe("Offer");
    expect(json.offers.price).toBe("1499.00");
    expect(json.offers.availability).toBe("https://schema.org/OutOfStock");
    expect("aggregateRating" in json).toBe(false);
    expect("image" in json).toBe(false);
  });
});

describe("breadcrumbJsonLd and organizationJsonLd", () => {
  it("numbers the crumbs from 1 and makes the links absolute", () => {
    const json = breadcrumbJsonLd([{ name: "Shop", path: "/shop" }, { name: "X", path: "/shop/x" }], BASE) as Record<string, any>;
    expect(json.itemListElement.map((item: { position: number }) => item.position)).toEqual([1, 2]);
    expect(json.itemListElement[1].item).toBe("https://shop.example/shop/x");
  });

  it("returns an Organization and a WebSite entry", () => {
    expect(organizationJsonLd(BASE)).toHaveLength(2);
  });
});

describe("serializeJsonLd", () => {
  it("cannot be broken out of a <script> tag, and still parses back to the same data", () => {
    const data = { "@type": "Product", name: "Evil </script><script>alert(1)</script>" };
    const text = serializeJsonLd(data);
    expect(text).not.toContain("</script>");
    expect(text).not.toContain("<");
    expect(JSON.parse(text)).toEqual(data);
  });
});

describe("emailImageUrl", () => {
  it("passes https raster images through", () => {
    expect(emailImageUrl("https://utfs.io/f/a.jpg")).toBe("https://utfs.io/f/a.jpg");
  });

  it("drops SVG, relative, plain-http and missing URLs, which mail clients can't show", () => {
    expect(emailImageUrl("https://x.com/a.SVG?v=1")).toBeNull();
    expect(emailImageUrl("/seed/a.jpg")).toBeNull();
    expect(emailImageUrl("http://x.com/a.jpg")).toBeNull();
    expect(emailImageUrl(undefined)).toBeNull();
    expect(emailImageUrl("")).toBeNull();
  });
});
