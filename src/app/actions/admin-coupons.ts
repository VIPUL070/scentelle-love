"use server";

import { revalidatePath } from "next/cache";

import { ActionError, handleActionError, ok, type ActionResult } from "@/lib/action-result";
import { assertAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { couponSchema, type CouponFormInput } from "@/lib/validations/coupon";

const refresh = () => revalidatePath("/admin/coupons");

export async function createCoupon(input: CouponFormInput): Promise<ActionResult> {
  try {
    await assertAdmin();
    await db.coupon.create({ data: couponSchema.parse(input) });
    refresh();
    return ok();
  } catch (error) {
    return handleActionError(error, "createCoupon");
  }
}

export async function updateCoupon(id: string, input: CouponFormInput): Promise<ActionResult> {
  try {
    await assertAdmin();
    await db.coupon.update({ where: { id }, data: couponSchema.parse(input) });
    refresh();
    return ok();
  } catch (error) {
    return handleActionError(error, "updateCoupon");
  }
}

export async function setCouponActive(id: string, isActive: boolean): Promise<ActionResult> {
  try {
    await assertAdmin();
    await db.coupon.update({ where: { id }, data: { isActive } });
    refresh();
    return ok();
  } catch (error) {
    return handleActionError(error, "setCouponActive");
  }
}

/** Codes already used on an order are kept (deactivate them instead) so order history stays accurate. */
export async function deleteCoupon(id: string): Promise<ActionResult> {
  try {
    await assertAdmin();
    const used = await db.order.count({ where: { couponId: id } });
    if (used > 0) throw new ActionError("This code has been used on orders. Deactivate it instead of deleting it.");
    await db.coupon.delete({ where: { id } });
    refresh();
    return ok();
  } catch (error) {
    return handleActionError(error, "deleteCoupon");
  }
}
