"use server";

import { z } from "zod";

import { ActionError, handleActionError, ok, type ActionResult } from "@/lib/action-result";
import { checkCouponEligibility, toCouponRule } from "@/lib/coupons";
import { db } from "@/lib/db";
import { calculateSubtotal, evaluateCoupon, type CouponRule } from "@/lib/pricing";
import { applyCouponSchema, type ApplyCouponInput } from "@/lib/validations/coupon";

export interface CartSnapshot {
  variantId: string;
  inventoryCount: number;
  priceInCents: number;
  compareAtPrice: number | null;
}

const variantIdsSchema = z.array(z.string().min(1).max(60)).max(50);

/**
 * Live price and stock for the variants in a customer's cart. Variants that no longer exist
 * (or whose product was archived) are simply absent, which the client treats as "remove this line".
 */
export async function getCartSnapshots(variantIds: string[]): Promise<ActionResult<CartSnapshot[]>> {
  try {
    const ids = [...new Set(variantIdsSchema.parse(variantIds))];
    if (ids.length === 0) return ok([]);

    const rows = await db.productVariant.findMany({
      where: { id: { in: ids }, product: { isArchived: false } },
      select: { id: true, inventoryCount: true, priceInCents: true, compareAtPrice: true },
    });

    return ok(
      rows.map((row) => ({
        variantId: row.id,
        inventoryCount: Math.max(0, row.inventoryCount),
        priceInCents: row.priceInCents,
        compareAtPrice:
          row.compareAtPrice !== null && row.compareAtPrice > row.priceInCents ? row.compareAtPrice : null,
      })),
    );
  } catch (error) {
    return handleActionError(error, "getCartSnapshots");
  }
}

/**
 * "Apply code" box. The cart is re-priced from the database (the browser only sends variant ids
 * and quantities), then the code is checked against that real subtotal.
 */
export async function applyCouponCode(input: ApplyCouponInput): Promise<ActionResult<CouponRule>> {
  try {
    const { code, items } = applyCouponSchema.parse(input);

    const variants = await db.productVariant.findMany({
      where: { id: { in: items.map((item) => item.variantId) }, product: { isArchived: false } },
      select: { id: true, priceInCents: true },
    });
    const priceById = new Map(variants.map((variant) => [variant.id, variant.priceInCents]));

    const lines = items.flatMap((item) => {
      const price = priceById.get(item.variantId);
      return price === undefined ? [] : [{ priceInCents: price, quantity: item.quantity }];
    });
    if (lines.length === 0) throw new ActionError("Your cart is empty.");

    const subtotal = calculateSubtotal(lines);
    const coupon = await db.coupon.findUnique({ where: { code } });

    const problem = checkCouponEligibility(coupon, subtotal);
    if (problem || !coupon) throw new ActionError(problem ?? "That code isn't valid.");

    const rule = toCouponRule(coupon);
    if (evaluateCoupon(subtotal, rule).discountInCents <= 0) {
      throw new ActionError("That code doesn't change your total.");
    }
    return ok(rule);
  } catch (error) {
    return handleActionError(error, "applyCouponCode");
  }
}
