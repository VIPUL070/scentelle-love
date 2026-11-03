"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { createCoupon, deleteCoupon, updateCoupon } from "@/app/actions/admin-coupons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { EMPTY_COUPON, toCouponPayload, type CouponFormValues } from "@/lib/admin-coupon-form";
import { couponSchema } from "@/lib/validations/coupon";

interface CouponFormProps {
  couponId?: string;
  initialValues?: CouponFormValues;
  usedCount?: number;
}

const FIELDS = { code: "code", discountValue: "discountValue", minOrderValue: "minOrderRupees", maxUses: "maxUses", expiresAt: "expiresAt" } as const;

export function CouponForm({ couponId, initialValues, usedCount }: CouponFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    setError,
    watch,
    formState: { errors },
  } = useForm<CouponFormValues>({ defaultValues: initialValues ?? EMPTY_COUPON });

  const isPercent = watch("discountType") === "PERCENT";

  function onSubmit(values: CouponFormValues) {
    const payload = toCouponPayload(values);
    const parsed = couponSchema.safeParse(payload);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0]) as keyof typeof FIELDS;
        const field = FIELDS[key];
        if (field) setError(field, { message: issue.message });
      }
      return;
    }
    startTransition(async () => {
      const result = couponId ? await updateCoupon(couponId, payload) : await createCoupon(payload);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(couponId ? "Coupon saved" : "Coupon created");
      router.push("/admin/coupons");
      router.refresh();
    });
  }

  function remove() {
    if (!couponId || !window.confirm("Delete this code?")) return;
    startTransition(async () => {
      const result = await deleteCoupon(couponId);
      if (result.success) {
        toast.success("Coupon deleted");
        router.push("/admin/coupons");
        router.refresh();
      } else toast.error(result.error);
    });
  }

  const err = (message?: string) => message && <p role="alert" className="mt-1.5 text-sm text-destructive">{message}</p>;

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid max-w-2xl gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <label htmlFor="code" className="mb-1.5 block text-sm">
          Code
        </label>
        <Input id="code" autoCapitalize="characters" {...register("code")} />
        {err(errors.code?.message)}
      </div>

      <div>
        <label htmlFor="discountType" className="mb-1.5 block text-sm">
          Discount type
        </label>
        <Select id="discountType" {...register("discountType")}>
          <option value="PERCENT">Percentage off</option>
          <option value="AMOUNT">Fixed amount off</option>
        </Select>
      </div>
      <div>
        <label htmlFor="discountValue" className="mb-1.5 block text-sm">
          {isPercent ? "Percent off" : "Amount off (₹)"}
        </label>
        <Input id="discountValue" inputMode="decimal" {...register("discountValue")} />
        {err(errors.discountValue?.message)}
      </div>

      <div>
        <label htmlFor="minOrderRupees" className="mb-1.5 block text-sm">
          Minimum order (₹)
        </label>
        <Input id="minOrderRupees" inputMode="decimal" {...register("minOrderRupees")} />
        {err(errors.minOrderRupees?.message)}
      </div>
      <div>
        <label htmlFor="maxUses" className="mb-1.5 block text-sm">
          Maximum uses
        </label>
        <Input id="maxUses" inputMode="numeric" placeholder="Unlimited" {...register("maxUses")} />
        {err(errors.maxUses?.message)}
      </div>

      <div>
        <label htmlFor="expiresAt" className="mb-1.5 block text-sm">
          Last day it works (optional)
        </label>
        <Input id="expiresAt" type="date" {...register("expiresAt")} />
        {err(errors.expiresAt?.message)}
      </div>
      <label className="flex min-h-touch cursor-pointer items-center gap-3 self-end text-sm">
        <input type="checkbox" className="size-4 accent-candle-primary" {...register("isActive")} />
        Active
      </label>

      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <Button type="submit" size="lg" loading={isPending}>
          {couponId ? "Save changes" : "Create coupon"}
        </Button>
        {couponId && (
          <Button type="button" variant="ghost" loading={isPending} onClick={remove}>
            Delete
          </Button>
        )}
        {usedCount !== undefined && <span className="text-sm text-candle-muted">Used {usedCount} {usedCount === 1 ? "time" : "times"}</span>}
      </div>
    </form>
  );
}
