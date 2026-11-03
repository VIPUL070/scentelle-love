import { z } from "zod";

import { cartLinesSchema } from "@/lib/validations/cart";

export const couponCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9][A-Z0-9_-]{2,31}$/, "Codes are 3–32 characters: letters, numbers, - or _.");

/** True only for real calendar dates, so "2026-02-31" is rejected rather than silently rolled over. */
function isRealIsoDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

/**
 * Expiry entered as a plain date ("2026-12-31", from <input type="date">).
 * The coupon stays valid through the end of that day in India Standard Time (UTC+05:30, no DST).
 */
const expiryDateSchema = z
  .string()
  .trim()
  .optional()
  .superRefine((value, ctx) => {
    if (value && !isRealIsoDate(value)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Enter a valid expiry date." });
    }
  })
  .transform((value) => (value ? new Date(`${value}T23:59:59+05:30`) : null));

/**
 * Admin "create / edit coupon" form. The *input* is form-shaped (type + value); the *output*
 * is the database shape (`discountPercent` / `discountAmount`, exactly one set).
 */
export const couponSchema = z
  .object({
    code: couponCodeSchema,
    discountType: z.enum(["PERCENT", "AMOUNT"]),
    /** Percent (1–100) for PERCENT; minor units (paise) for AMOUNT. */
    discountValue: z
      .number({ invalid_type_error: "Enter a discount value." })
      .int("Discount must be a whole number.")
      .positive("Discount must be greater than zero."),
    minOrderValue: z
      .number({ invalid_type_error: "Enter a minimum order value (0 for none)." })
      .int()
      .min(0),
    maxUses: z
      .number()
      .int()
      .positive("Max uses must be at least 1.")
      .nullish()
      .transform((value) => value ?? null),
    isActive: z.boolean(),
    expiresAt: expiryDateSchema,
  })
  .superRefine((coupon, ctx) => {
    if (coupon.discountType === "PERCENT" && coupon.discountValue > 100) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "A percentage discount can't exceed 100.",
        path: ["discountValue"],
      });
    }
  })
  .transform((coupon) => ({
    code: coupon.code,
    discountPercent: coupon.discountType === "PERCENT" ? coupon.discountValue : null,
    discountAmount: coupon.discountType === "AMOUNT" ? coupon.discountValue : null,
    minOrderValue: coupon.minOrderValue,
    maxUses: coupon.maxUses,
    isActive: coupon.isActive,
    expiresAt: coupon.expiresAt,
  }));

/** Storefront "Apply code" box: the cart is re-priced server-side to evaluate the coupon. */
export const applyCouponSchema = z.object({
  code: couponCodeSchema,
  items: cartLinesSchema,
});

export type CouponInput = z.infer<typeof couponSchema>;
export type CouponFormInput = z.input<typeof couponSchema>;
export type ApplyCouponInput = z.infer<typeof applyCouponSchema>;
