import { describe, expect, it } from "vitest";

import { checkCouponEligibility, toCouponRule, type CouponRecord } from "@/lib/coupons";

const NOW = new Date("2026-11-01T10:00:00.000Z");

function coupon(overrides: Partial<CouponRecord> = {}): CouponRecord {
  return {
    code: "WELCOME10",
    discountPercent: 10,
    discountAmount: null,
    minOrderValue: 0,
    maxUses: null,
    usedCount: 0,
    isActive: true,
    expiresAt: null,
    ...overrides,
  };
}

describe("checkCouponEligibility", () => {
  it("accepts a healthy coupon", () => {
    expect(checkCouponEligibility(coupon(), 50000, NOW)).toBeNull();
  });

  it("gives unknown and switched-off codes the SAME message, so codes can't be probed", () => {
    const unknown = checkCouponEligibility(null, 50000, NOW);
    const inactive = checkCouponEligibility(coupon({ isActive: false }), 50000, NOW);
    expect(unknown).toBe("That code isn't valid.");
    expect(inactive).toBe(unknown);
    expect(checkCouponEligibility(undefined, 50000, NOW)).toBe(unknown);
  });

  it("expires a coupon at its expiry instant (the expiry moment itself is already too late)", () => {
    expect(checkCouponEligibility(coupon({ expiresAt: new Date(NOW.getTime() + 1) }), 50000, NOW)).toBeNull();
    expect(checkCouponEligibility(coupon({ expiresAt: new Date(NOW.getTime()) }), 50000, NOW)).toBe("This code has expired.");
    expect(checkCouponEligibility(coupon({ expiresAt: new Date(NOW.getTime() - 1) }), 50000, NOW)).toBe("This code has expired.");
  });

  it("enforces the usage limit, and treats no limit as unlimited", () => {
    expect(checkCouponEligibility(coupon({ maxUses: 5, usedCount: 4 }), 50000, NOW)).toBeNull();
    expect(checkCouponEligibility(coupon({ maxUses: 5, usedCount: 5 }), 50000, NOW)).toBe("This code has reached its usage limit.");
    expect(checkCouponEligibility(coupon({ maxUses: null, usedCount: 99999 }), 50000, NOW)).toBeNull();
  });

  it("explains the minimum order value in rupees", () => {
    const message = checkCouponEligibility(coupon({ minOrderValue: 150000 }), 149999, NOW);
    expect(message).toContain("₹1,500");
    expect(checkCouponEligibility(coupon({ minOrderValue: 150000 }), 150000, NOW)).toBeNull();
  });
});

describe("toCouponRule", () => {
  it("keeps only the fields the pricing rules need", () => {
    expect(toCouponRule(coupon({ code: "FLAT200", discountPercent: null, discountAmount: 20000, minOrderValue: 150000 }))).toEqual({
      code: "FLAT200",
      discountPercent: null,
      discountAmount: 20000,
      minOrderValue: 150000,
    });
  });
});
