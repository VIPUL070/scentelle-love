import { describe, expect, it } from "vitest";

import { fromCoupon, toCouponPayload, EMPTY_COUPON } from "@/lib/admin-coupon-form";
import {
  EMPTY_PRODUCT,
  EMPTY_VARIANT,
  fromProduct,
  issuePathToField,
  paiseToRupees,
  rupeesToPaise,
  splitNotes,
  toProductPayload,
  type ProductFormValues,
} from "@/lib/admin-product-form";
import { couponSchema } from "@/lib/validations/coupon";
import { productSchema } from "@/lib/validations/product";

describe("rupeesToPaise", () => {
  it.each([
    ["299", 29900],
    ["1,499", 149900],
    ["₹ 299.50", 29950],
    ["19.99", 1999], // 19.99 * 100 is 1998.9999999999998 in floating point
    ["0.1", 10],
    ["  ", null],
    ["", null],
  ])("turns %j into %j", (text, expected) => {
    expect(rupeesToPaise(text)).toBe(expected);
  });

  it("returns NaN for text that is not a number, so validation catches it", () => {
    expect(Number.isNaN(rupeesToPaise("abc"))).toBe(true);
  });
});

describe("paiseToRupees", () => {
  it("shows whole and fractional rupees, and blank for nothing", () => {
    expect(paiseToRupees(29900)).toBe("299");
    expect(paiseToRupees(29950)).toBe("299.5");
    expect(paiseToRupees(null)).toBe("");
    expect(paiseToRupees(undefined)).toBe("");
  });
});

describe("splitNotes", () => {
  it("splits on commas and new lines and drops blanks", () => {
    expect(splitNotes("rose, oudh\n musk ,, \n")).toEqual(["rose", "oudh", "musk"]);
    expect(splitNotes("")).toEqual([]);
  });
});

const formValues: ProductFormValues = {
  ...EMPTY_PRODUCT,
  title: "Rose Oudh Jar Candle",
  slug: "rose-oudh-jar-candle",
  description: "Rich, elegant and enchanting: fresh rose and deep oudh.",
  categoryId: "cat_1",
  scentFamilies: ["FLORAL", "WOODY"],
  waxType: "Soy wax",
  topNotes: "rose, oudh",
  variants: [
    { ...EMPTY_VARIANT, title: "Small", sku: "roj-s", priceRupees: "159", compareAtRupees: "", inventoryCount: "10", images: ["/a.jpg"] },
    { ...EMPTY_VARIANT, title: "Large", sku: "roj-l", priceRupees: "1,249.50", compareAtRupees: "1,500", inventoryCount: "5", images: ["/a.jpg"] },
  ],
};

describe("toProductPayload", () => {
  it("converts the rupee text and note text the form holds into what the schema expects", () => {
    const payload = toProductPayload(formValues);
    expect(payload.topNotes).toEqual(["rose", "oudh"]);
    expect(payload.variants[0]).toMatchObject({ priceInCents: 15900, compareAtPrice: null, inventoryCount: 10 });
    expect(payload.variants[1]).toMatchObject({ priceInCents: 124950, compareAtPrice: 150000, inventoryCount: 5 });
  });

  it("produces a payload the product schema accepts", () => {
    const parsed = productSchema.safeParse(toProductPayload(formValues));
    expect(parsed.success).toBe(true);
  });

  it("reports a blank price and blank stock as errors on the right form fields", () => {
    const broken = { ...formValues, variants: [{ ...formValues.variants[0]!, priceRupees: "", inventoryCount: "" }] };
    const result = productSchema.safeParse(toProductPayload(broken));
    expect(result.success).toBe(false);
    if (!result.success) {
      const fields = result.error.issues.map((issue) => issuePathToField(issue.path));
      expect(fields).toContain("variants.0.priceRupees");
      expect(fields).toContain("variants.0.inventoryCount");
    }
  });
});

describe("fromProduct", () => {
  it("round-trips: a stored product opened in the form and saved again is unchanged", () => {
    const row = {
      title: "Rose Oudh Jar Candle",
      slug: "rose-oudh-jar-candle",
      description: "Rich, elegant and enchanting: fresh rose and deep oudh.",
      shortDesc: null,
      categoryId: "cat_1",
      isFeatured: true,
      isArchived: false,
      scentFamilies: ["FLORAL", "WOODY"] as const,
      burnTime: "",
      waxType: "Soy wax",
      wickType: "",
      topNotes: ["rose", "oudh"],
      heartNotes: [],
      baseNotes: [],
      variants: [{ id: "v1", title: "Small", sku: "ROJ-S", priceInCents: 15900, compareAtPrice: 19900, inventoryCount: 10, images: ["/a.jpg"] }],
    };
    const payload = toProductPayload(fromProduct(row));
    expect(payload).toMatchObject({
      title: row.title,
      shortDesc: "",
      isFeatured: true,
      scentFamilies: ["FLORAL", "WOODY"],
      topNotes: ["rose", "oudh"],
    });
    expect(payload.variants[0]).toMatchObject({ id: "v1", priceInCents: 15900, compareAtPrice: 19900, inventoryCount: 10 });
  });
});

describe("issuePathToField", () => {
  it("renames price fields to the form's rupee inputs and groups note errors on their text box", () => {
    expect(issuePathToField(["variants", 0, "priceInCents"])).toBe("variants.0.priceRupees");
    expect(issuePathToField(["variants", 2, "compareAtPrice"])).toBe("variants.2.compareAtRupees");
    expect(issuePathToField(["topNotes", 3])).toBe("topNotes");
    expect(issuePathToField(["title"])).toBe("title");
  });
});

describe("coupon form", () => {
  it("builds a percent payload and an amount payload (rupees become paise)", () => {
    expect(toCouponPayload({ ...EMPTY_COUPON, code: "save10", discountValue: "10" })).toMatchObject({ discountType: "PERCENT", discountValue: 10, minOrderValue: 0, maxUses: null });
    expect(toCouponPayload({ ...EMPTY_COUPON, code: "flat200", discountType: "AMOUNT", discountValue: "200", minOrderRupees: "1,500", maxUses: "50" })).toMatchObject({
      discountType: "AMOUNT",
      discountValue: 20000,
      minOrderValue: 150000,
      maxUses: 50,
    });
  });

  it("sends NaN for a blank discount so the schema rejects it", () => {
    expect(couponSchema.safeParse(toCouponPayload({ ...EMPTY_COUPON, code: "SAVE10" })).success).toBe(false);
  });

  it("shows an expiry back as the same calendar date it was entered as (India time round trip)", () => {
    const parsed = couponSchema.parse(toCouponPayload({ ...EMPTY_COUPON, code: "SAVE10", discountValue: "10", expiresAt: "2026-12-31" }));
    const form = fromCoupon({
      code: parsed.code,
      discountPercent: parsed.discountPercent,
      discountAmount: parsed.discountAmount,
      minOrderValue: parsed.minOrderValue,
      maxUses: parsed.maxUses,
      isActive: parsed.isActive,
      expiresAt: parsed.expiresAt,
    });
    expect(form.expiresAt).toBe("2026-12-31");
    expect(form.discountType).toBe("PERCENT");
    expect(form.discountValue).toBe("10");
  });

  it("reads an amount coupon back in rupees", () => {
    const form = fromCoupon({ code: "FLAT200", discountPercent: null, discountAmount: 20000, minOrderValue: 150000, maxUses: null, isActive: true, expiresAt: null });
    expect(form).toMatchObject({ discountType: "AMOUNT", discountValue: "200", minOrderRupees: "1500", maxUses: "", expiresAt: "" });
  });
});
