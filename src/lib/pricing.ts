import { siteConfig } from "@/lib/config";

/**
 * Pure pricing helpers shared by the cart UI (display) and the checkout Server Action
 * (authoritative). They take integer minor units and have no I/O, so the number the
 * customer sees is, by construction, the number the server charges.
 */

export interface PricedLine {
  priceInCents: number;
  quantity: number;
}

export interface CouponRule {
  code: string;
  /** e.g. 15 for 15% off. Takes precedence when both are set. */
  discountPercent: number | null;
  /** Fixed amount off, in minor units. */
  discountAmount: number | null;
  /** Subtotal (minor units) required before the coupon applies. */
  minOrderValue: number;
}

export interface CouponEvaluation {
  /** Amount taken off the subtotal (0 when not applicable). */
  discountInCents: number;
  /** Why the coupon isn't applying, if it isn't. Safe to show to the customer. */
  reason?: string;
}

export interface OrderTotals {
  subtotalInCents: number;
  discountInCents: number;
  shippingInCents: number;
  totalInCents: number;
  /** Spend still needed for free shipping (0 once reached or when the cart is empty). */
  freeShippingRemainingInCents: number;
  qualifiesForFreeShipping: boolean;
  /** 0–100, for the shipping progress bar. */
  freeShippingProgress: number;
}

export function calculateSubtotal(lines: readonly PricedLine[]): number {
  return lines.reduce((sum, line) => sum + line.priceInCents * line.quantity, 0);
}

export function evaluateCoupon(
  subtotalInCents: number,
  coupon: CouponRule | null | undefined,
): CouponEvaluation {
  if (!coupon || subtotalInCents <= 0) return { discountInCents: 0 };

  if (subtotalInCents < coupon.minOrderValue) {
    return {
      discountInCents: 0,
      reason: "Spend a little more to use this code.",
    };
  }

  let discount = 0;
  if (coupon.discountPercent != null) {
    const pct = Math.min(100, Math.max(0, coupon.discountPercent));
    discount = Math.floor((subtotalInCents * pct) / 100);
  } else if (coupon.discountAmount != null) {
    discount = Math.max(0, coupon.discountAmount);
  }

  // A discount can never push the subtotal below zero.
  return { discountInCents: Math.min(discount, subtotalInCents) };
}

export function calculateShipping(discountedSubtotalInCents: number): number {
  if (discountedSubtotalInCents <= 0) return 0;
  return discountedSubtotalInCents >= siteConfig.freeShippingThresholdInCents
    ? 0
    : siteConfig.flatShippingInCents;
}

export function calculateTotals(
  lines: readonly PricedLine[],
  coupon?: CouponRule | null,
): OrderTotals {
  const subtotalInCents = calculateSubtotal(lines);
  const { discountInCents } = evaluateCoupon(subtotalInCents, coupon);
  const discounted = subtotalInCents - discountInCents;
  const shippingInCents = calculateShipping(discounted);

  const threshold = siteConfig.freeShippingThresholdInCents;
  const hasItems = subtotalInCents > 0;
  const qualifiesForFreeShipping = hasItems && discounted >= threshold;
  const freeShippingRemainingInCents = hasItems ? Math.max(0, threshold - discounted) : 0;
  const freeShippingProgress = hasItems ? Math.min(100, Math.round((discounted / threshold) * 100)) : 0;

  return {
    subtotalInCents,
    discountInCents,
    shippingInCents,
    totalInCents: discounted + shippingInCents,
    freeShippingRemainingInCents,
    qualifiesForFreeShipping,
    freeShippingProgress,
  };
}
