import { describe, expect, it } from "vitest";

import { siteConfig } from "@/lib/config";
import { calculateShipping, calculateSubtotal, calculateTotals, evaluateCoupon, type CouponRule } from "@/lib/pricing";

const THRESHOLD = siteConfig.freeShippingThresholdInCents;
const FLAT = siteConfig.flatShippingInCents;

const percent = (discountPercent: number, minOrderValue = 0): CouponRule => ({
  code: "PCT",
  discountPercent,
  discountAmount: null,
  minOrderValue,
});
const amount = (discountAmount: number, minOrderValue = 0): CouponRule => ({
  code: "AMT",
  discountPercent: null,
  discountAmount,
  minOrderValue,
});

describe("calculateSubtotal", () => {
  it("is 0 for an empty cart", () => {
    expect(calculateSubtotal([])).toBe(0);
  });

  it("multiplies price by quantity and sums the lines", () => {
    expect(
      calculateSubtotal([
        { priceInCents: 19900, quantity: 2 },
        { priceInCents: 9900, quantity: 1 },
      ]),
    ).toBe(49700);
  });
});

describe("evaluateCoupon", () => {
  it("gives no discount without a coupon or with an empty cart", () => {
    expect(evaluateCoupon(50000, null)).toEqual({ discountInCents: 0 });
    expect(evaluateCoupon(50000, undefined)).toEqual({ discountInCents: 0 });
    expect(evaluateCoupon(0, percent(10))).toEqual({ discountInCents: 0 });
  });

  it("rounds a percentage discount DOWN to a whole paisa", () => {
    // 10% of ₹199.99 = 1999.9 paise → 1999
    expect(evaluateCoupon(19999, percent(10)).discountInCents).toBe(1999);
    expect(evaluateCoupon(10001, percent(15)).discountInCents).toBe(1500);
  });

  it("applies a fixed amount", () => {
    expect(evaluateCoupon(50000, amount(20000)).discountInCents).toBe(20000);
  });

  it("never discounts more than the subtotal", () => {
    expect(evaluateCoupon(15000, amount(20000)).discountInCents).toBe(15000);
    expect(evaluateCoupon(15000, percent(100)).discountInCents).toBe(15000);
  });

  it("clamps a percentage outside 0-100 and ignores a negative fixed amount", () => {
    expect(evaluateCoupon(10000, percent(250)).discountInCents).toBe(10000);
    expect(evaluateCoupon(10000, percent(-5)).discountInCents).toBe(0);
    expect(evaluateCoupon(10000, amount(-500)).discountInCents).toBe(0);
  });

  it("prefers the percentage when a rule has both", () => {
    const both: CouponRule = { code: "BOTH", discountPercent: 10, discountAmount: 99999, minOrderValue: 0 };
    expect(evaluateCoupon(20000, both).discountInCents).toBe(2000);
  });

  it("gives a safe reason and no discount below the minimum order value", () => {
    const result = evaluateCoupon(14999, percent(10, 15000));
    expect(result.discountInCents).toBe(0);
    expect(result.reason).toBeTruthy();
    expect(evaluateCoupon(15000, percent(10, 15000)).discountInCents).toBe(1500);
  });
});

describe("calculateShipping", () => {
  it("is free for an empty cart (nothing to ship)", () => {
    expect(calculateShipping(0)).toBe(0);
  });

  it("charges the flat fee below the threshold, one paisa under included", () => {
    expect(calculateShipping(1)).toBe(FLAT);
    expect(calculateShipping(THRESHOLD - 1)).toBe(FLAT);
  });

  it("is free at exactly the threshold and above", () => {
    expect(calculateShipping(THRESHOLD)).toBe(0);
    expect(calculateShipping(THRESHOLD * 3)).toBe(0);
  });
});

describe("calculateTotals", () => {
  it("returns all zeros for an empty cart", () => {
    expect(calculateTotals([])).toEqual({
      subtotalInCents: 0,
      discountInCents: 0,
      shippingInCents: 0,
      totalInCents: 0,
      freeShippingRemainingInCents: 0,
      qualifiesForFreeShipping: false,
      freeShippingProgress: 0,
    });
  });

  it("adds shipping below the threshold and reports how much more to spend", () => {
    const totals = calculateTotals([{ priceInCents: 20000, quantity: 1 }]);
    expect(totals.shippingInCents).toBe(FLAT);
    expect(totals.totalInCents).toBe(20000 + FLAT);
    expect(totals.freeShippingRemainingInCents).toBe(THRESHOLD - 20000);
    expect(totals.qualifiesForFreeShipping).toBe(false);
    expect(totals.freeShippingProgress).toBe(Math.round((20000 / THRESHOLD) * 100));
  });

  it("is free shipping with progress capped at 100 once the threshold is reached", () => {
    const totals = calculateTotals([{ priceInCents: THRESHOLD * 2, quantity: 1 }]);
    expect(totals.shippingInCents).toBe(0);
    expect(totals.qualifiesForFreeShipping).toBe(true);
    expect(totals.freeShippingRemainingInCents).toBe(0);
    expect(totals.freeShippingProgress).toBe(100);
  });

  it("judges free shipping AFTER the discount: a coupon can take the cart back under the threshold", () => {
    const lines = [{ priceInCents: THRESHOLD, quantity: 1 }];
    expect(calculateTotals(lines).shippingInCents).toBe(0);

    const withCoupon = calculateTotals(lines, amount(10000));
    expect(withCoupon.discountInCents).toBe(10000);
    expect(withCoupon.shippingInCents).toBe(FLAT);
    expect(withCoupon.totalInCents).toBe(THRESHOLD - 10000 + FLAT);
    expect(withCoupon.qualifiesForFreeShipping).toBe(false);
  });

  it("holds the arithmetic invariants over many generated carts", () => {
    // Deterministic pseudo-random numbers (mulberry32), so a failure is reproducible.
    let seed = 42;
    const random = () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    for (let run = 0; run < 500; run += 1) {
      const lines = Array.from({ length: 1 + Math.floor(random() * 5) }, () => ({
        priceInCents: 1 + Math.floor(random() * 50000),
        quantity: 1 + Math.floor(random() * 10),
      }));
      const coupon = random() < 0.5 ? percent(Math.floor(random() * 120)) : amount(Math.floor(random() * 200000));
      const totals = calculateTotals(lines, coupon);

      expect(totals.discountInCents).toBeGreaterThan(-1);
      expect(totals.discountInCents).toBeLessThan(totals.subtotalInCents + 1);
      expect(totals.totalInCents).toBe(totals.subtotalInCents - totals.discountInCents + totals.shippingInCents);
      expect(Number.isInteger(totals.totalInCents)).toBe(true);
      expect(totals.freeShippingProgress).toBeLessThan(101);
    }
  });
});
