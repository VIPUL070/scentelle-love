import type { CouponRule } from "@/lib/pricing";
import { formatPrice } from "@/lib/utils";

/** The coupon columns the rules need (a Prisma `Coupon` row satisfies this). */
export interface CouponRecord {
  code: string;
  discountPercent: number | null;
  discountAmount: number | null;
  minOrderValue: number;
  maxUses: number | null;
  usedCount: number;
  isActive: boolean;
  expiresAt: Date | null;
}

/**
 * Why a coupon can't be used right now: a message safe to show the customer, or `null` when it
 * is fine. One function for the cart's "Apply" box and the checkout, so both always agree.
 * Unknown and switched-off codes get the same message so codes can't be probed.
 */
export function checkCouponEligibility(
  coupon: CouponRecord | null | undefined,
  subtotalInCents: number,
  now: Date = new Date(),
): string | null {
  if (!coupon || !coupon.isActive) return "That code isn't valid.";
  if (coupon.expiresAt && coupon.expiresAt.getTime() <= now.getTime()) return "This code has expired.";
  if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) return "This code has reached its usage limit.";
  if (subtotalInCents < coupon.minOrderValue) {
    return `Spend ${formatPrice(coupon.minOrderValue, { compact: true })} or more to use this code.`;
  }
  return null;
}

export function toCouponRule(coupon: CouponRecord): CouponRule {
  return {
    code: coupon.code,
    discountPercent: coupon.discountPercent,
    discountAmount: coupon.discountAmount,
    minOrderValue: coupon.minOrderValue,
  };
}
