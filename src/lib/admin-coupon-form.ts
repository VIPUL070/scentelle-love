import { paiseToRupees, rupeesToPaise } from "@/lib/admin-product-form";
import type { CouponFormInput } from "@/lib/validations/coupon";

export interface CouponFormValues {
  code: string;
  discountType: "PERCENT" | "AMOUNT";
  /** Percent (e.g. "10") or rupees (e.g. "200") depending on `discountType`. */
  discountValue: string;
  minOrderRupees: string;
  maxUses: string;
  isActive: boolean;
  /** yyyy-mm-dd or "". */
  expiresAt: string;
}

export const EMPTY_COUPON: CouponFormValues = {
  code: "",
  discountType: "PERCENT",
  discountValue: "",
  minOrderRupees: "0",
  maxUses: "",
  isActive: true,
  expiresAt: "",
};

export function toCouponPayload(values: CouponFormValues): CouponFormInput {
  const value = values.discountValue.trim();
  const discountValue = value === "" ? Number.NaN : values.discountType === "PERCENT" ? Number(value) : (rupeesToPaise(value) ?? Number.NaN);
  const maxUses = values.maxUses.trim();

  return {
    code: values.code,
    discountType: values.discountType,
    discountValue,
    minOrderValue: rupeesToPaise(values.minOrderRupees) ?? 0,
    maxUses: maxUses === "" ? null : Number(maxUses),
    isActive: values.isActive,
    expiresAt: values.expiresAt || undefined,
  };
}

const IST_OFFSET_MS = 330 * 60_000;

interface CouponRow {
  code: string;
  discountPercent: number | null;
  discountAmount: number | null;
  minOrderValue: number;
  maxUses: number | null;
  isActive: boolean;
  expiresAt: Date | null;
}

export function fromCoupon(coupon: CouponRow): CouponFormValues {
  const percent = coupon.discountPercent !== null;
  return {
    code: coupon.code,
    discountType: percent ? "PERCENT" : "AMOUNT",
    discountValue: percent ? String(coupon.discountPercent) : paiseToRupees(coupon.discountAmount),
    minOrderRupees: paiseToRupees(coupon.minOrderValue),
    maxUses: coupon.maxUses === null ? "" : String(coupon.maxUses),
    isActive: coupon.isActive,
    // Stored as the end of that day in India time: show the same calendar date back.
    expiresAt: coupon.expiresAt ? new Date(coupon.expiresAt.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10) : "",
  };
}
