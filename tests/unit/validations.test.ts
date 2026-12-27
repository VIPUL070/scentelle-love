import { describe, expect, it } from "vitest";

import { INDIAN_STATES } from "@/lib/india";
import { cartLinesSchema, cartLineSchema } from "@/lib/validations/cart";
import { addressSchema, checkoutSchema, emailSchema, phoneSchema } from "@/lib/validations/checkout";
import { dedupeCaseInsensitive, optionalText, slugSchema } from "@/lib/validations/common";
import { applyCouponSchema, couponCodeSchema, couponSchema } from "@/lib/validations/coupon";
import { newsletterSchema } from "@/lib/validations/newsletter";
import { fulfilmentSchema } from "@/lib/validations/order-admin";

const validAddress = {
  fullName: "Asha Rao",
  phone: "98765 43210",
  street: "12 MG Road",
  city: "Bengaluru",
  state: "Karnataka",
  postalCode: "560001",
  country: "IN" as const,
};

describe("phoneSchema", () => {
  it.each([
    ["9876543210", "9876543210"],
    ["98765 43210", "9876543210"],
    ["+91 98765-43210", "9876543210"],
    ["919876543210", "9876543210"],
    ["09876543210", "9876543210"],
    ["(98765) 43210", "9876543210"],
  ])("accepts %s as %s", (input, expected) => {
    expect(phoneSchema.parse(input)).toBe(expected);
  });

  it.each(["", "12345", "5876543210", "98765432", "98765432101", "abcdefghij", "+1 9876543210"])("rejects %s", (input) => {
    expect(phoneSchema.safeParse(input).success).toBe(false);
  });
});

describe("emailSchema", () => {
  it("trims and lower-cases", () => {
    expect(emailSchema.parse("  Asha@Example.COM ")).toBe("asha@example.com");
  });

  it("rejects blank, malformed and over-long addresses", () => {
    expect(emailSchema.safeParse("").success).toBe(false);
    expect(emailSchema.safeParse("not-an-email").success).toBe(false);
    expect(emailSchema.safeParse(`${"a".repeat(250)}@x.com`).success).toBe(false);
  });
});

describe("addressSchema", () => {
  it("accepts a valid Indian address and normalises the phone", () => {
    const parsed = addressSchema.parse(validAddress);
    expect(parsed.phone).toBe("9876543210");
    expect(parsed.apartment).toBeUndefined();
  });

  it("accepts every state and union territory in the list", () => {
    for (const state of INDIAN_STATES) {
      expect(addressSchema.safeParse({ ...validAddress, state }).success).toBe(true);
    }
    expect(INDIAN_STATES).toHaveLength(36);
  });

  it("rejects an unknown state, a PIN code starting with 0, a short PIN and another country", () => {
    expect(addressSchema.safeParse({ ...validAddress, state: "Atlantis" }).success).toBe(false);
    expect(addressSchema.safeParse({ ...validAddress, postalCode: "060001" }).success).toBe(false);
    expect(addressSchema.safeParse({ ...validAddress, postalCode: "56001" }).success).toBe(false);
    expect(addressSchema.safeParse({ ...validAddress, country: "US" }).success).toBe(false);
  });

  it("turns a blank apartment into undefined", () => {
    expect(addressSchema.parse({ ...validAddress, apartment: "   " }).apartment).toBeUndefined();
    expect(addressSchema.parse({ ...validAddress, apartment: " Flat 4B " }).apartment).toBe("Flat 4B");
  });
});

describe("cart schemas", () => {
  it("accepts whole quantities from 1 up to the per-line cap", () => {
    expect(cartLineSchema.safeParse({ variantId: "v1", quantity: 1 }).success).toBe(true);
    expect(cartLineSchema.safeParse({ variantId: "v1", quantity: 10 }).success).toBe(true);
  });

  it.each([0, -1, 11, 1.5, Number.NaN])("rejects quantity %s", (quantity) => {
    expect(cartLineSchema.safeParse({ variantId: "v1", quantity }).success).toBe(false);
  });

  it("rejects an empty cart, a duplicate variant and more than 50 lines", () => {
    expect(cartLinesSchema.safeParse([]).success).toBe(false);
    expect(
      cartLinesSchema.safeParse([
        { variantId: "v1", quantity: 1 },
        { variantId: "v1", quantity: 2 },
      ]).success,
    ).toBe(false);
    expect(cartLinesSchema.safeParse(Array.from({ length: 51 }, (_, i) => ({ variantId: `v${i}`, quantity: 1 }))).success).toBe(false);
  });
});

describe("checkoutSchema", () => {
  const base = {
    items: [{ variantId: "v1", quantity: 2 }],
    email: "Asha@Example.com",
    shippingAddress: validAddress,
    paymentProvider: "RAZORPAY" as const,
  };

  it("parses a complete checkout and upper-cases the coupon code", () => {
    const parsed = checkoutSchema.parse({ ...base, couponCode: " welcome10 " });
    expect(parsed.email).toBe("asha@example.com");
    expect(parsed.couponCode).toBe("WELCOME10");
  });

  it("treats a blank coupon code and blank notes as absent", () => {
    const parsed = checkoutSchema.parse({ ...base, couponCode: "  ", notes: "" });
    expect(parsed.couponCode).toBeUndefined();
    expect(parsed.notes).toBeUndefined();
  });

  it("only accepts the two supported payment providers", () => {
    expect(checkoutSchema.safeParse({ ...base, paymentProvider: "STRIPE" }).success).toBe(true);
    expect(checkoutSchema.safeParse({ ...base, paymentProvider: "PAYPAL" }).success).toBe(false);
  });

  it("does not let a client send a price (unknown keys are dropped)", () => {
    const parsed = checkoutSchema.parse({ ...base, totalInCents: 1, items: [{ variantId: "v1", quantity: 1, priceInCents: 1 }] });
    expect("totalInCents" in parsed).toBe(false);
    expect("priceInCents" in (parsed.items[0] ?? {})).toBe(false);
  });
});

describe("coupon schemas", () => {
  it("normalises and checks the code format", () => {
    expect(couponCodeSchema.parse(" flat200 ")).toBe("FLAT200");
    expect(couponCodeSchema.safeParse("ab").success).toBe(false);
    expect(couponCodeSchema.safeParse("has space").success).toBe(false);
    expect(couponCodeSchema.safeParse("A".repeat(33)).success).toBe(false);
  });

  const percent = { code: "save10", discountType: "PERCENT" as const, discountValue: 10, minOrderValue: 0, isActive: true };

  it("maps a PERCENT coupon to discountPercent and an AMOUNT coupon to discountAmount", () => {
    expect(couponSchema.parse(percent)).toMatchObject({ code: "SAVE10", discountPercent: 10, discountAmount: null, maxUses: null, expiresAt: null });
    expect(couponSchema.parse({ ...percent, discountType: "AMOUNT", discountValue: 20000 })).toMatchObject({
      discountPercent: null,
      discountAmount: 20000,
    });
  });

  it("rejects a percentage above 100, zero or fractional values", () => {
    expect(couponSchema.safeParse({ ...percent, discountValue: 101 }).success).toBe(false);
    expect(couponSchema.safeParse({ ...percent, discountValue: 0 }).success).toBe(false);
    expect(couponSchema.safeParse({ ...percent, discountValue: 10.5 }).success).toBe(false);
  });

  it("turns an expiry date into the END of that day in India time", () => {
    const parsed = couponSchema.parse({ ...percent, expiresAt: "2026-12-31" });
    expect(parsed.expiresAt?.toISOString()).toBe("2026-12-31T18:29:59.000Z");
  });

  it("rejects a date that does not exist", () => {
    expect(couponSchema.safeParse({ ...percent, expiresAt: "2026-02-30" }).success).toBe(false);
    expect(couponSchema.safeParse({ ...percent, expiresAt: "31/12/2026" }).success).toBe(false);
  });

  it("requires a positive max-uses when one is given", () => {
    expect(couponSchema.safeParse({ ...percent, maxUses: 0 }).success).toBe(false);
    expect(couponSchema.parse({ ...percent, maxUses: 50 }).maxUses).toBe(50);
  });

  it("applyCouponSchema needs a code and a valid cart", () => {
    expect(applyCouponSchema.safeParse({ code: "SAVE10", items: [{ variantId: "v1", quantity: 1 }] }).success).toBe(true);
    expect(applyCouponSchema.safeParse({ code: "SAVE10", items: [] }).success).toBe(false);
  });
});

describe("common helpers", () => {
  it("slugSchema accepts kebab-case only", () => {
    expect(slugSchema.parse(" White-Oudh ")).toBe("white-oudh");
    for (const bad of ["a", "has space", "double--hyphen", "-leading", "trailing-", "under_score", "ünï"]) {
      expect(slugSchema.safeParse(bad).success).toBe(false);
    }
  });

  it("dedupeCaseInsensitive keeps the first spelling and the order", () => {
    expect(dedupeCaseInsensitive(["Rose", "rose", "Oudh", "ROSE", "oudh"])).toEqual(["Rose", "Oudh"]);
  });

  it("optionalText trims, enforces the limit and maps blank to undefined", () => {
    const schema = optionalText(5);
    expect(schema.parse(undefined)).toBeUndefined();
    expect(schema.parse("   ")).toBeUndefined();
    expect(schema.parse(" abc ")).toBe("abc");
    expect(schema.safeParse("toolong").success).toBe(false);
  });
});

describe("newsletterSchema", () => {
  it("accepts an email and an empty honeypot field", () => {
    expect(newsletterSchema.parse({ email: "A@B.com" }).email).toBe("a@b.com");
    expect(newsletterSchema.parse({ email: "a@b.com", company: "" }).company).toBe("");
  });
});

describe("fulfilmentSchema", () => {
  it("requires a courier and tracking number to ship", () => {
    expect(fulfilmentSchema.safeParse({ action: "ship", orderId: "o1" }).success).toBe(false);
    expect(fulfilmentSchema.safeParse({ action: "ship", orderId: "o1", carrierName: "D", trackingNumber: "123" }).success).toBe(false);
    expect(fulfilmentSchema.safeParse({ action: "ship", orderId: "o1", carrierName: "DTDC", trackingNumber: "D123456" }).success).toBe(true);
  });

  it("accepts the other actions and rejects an unknown one", () => {
    expect(fulfilmentSchema.safeParse({ action: "deliver", orderId: "o1" }).success).toBe(true);
    expect(fulfilmentSchema.safeParse({ action: "cancel", orderId: "o1", reason: "Customer asked" }).success).toBe(true);
    expect(fulfilmentSchema.safeParse({ action: "refund", orderId: "o1" }).success).toBe(true);
    expect(fulfilmentSchema.safeParse({ action: "delete", orderId: "o1" }).success).toBe(false);
    expect(fulfilmentSchema.safeParse({ action: "deliver", orderId: "" }).success).toBe(false);
  });
});
