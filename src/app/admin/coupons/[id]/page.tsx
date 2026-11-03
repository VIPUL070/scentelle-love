import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CouponForm } from "@/components/admin/coupon-form";
import { PageHeader } from "@/components/admin/ui";
import { fromCoupon } from "@/lib/admin-coupon-form";
import { getCoupon } from "@/lib/queries/admin";

export const metadata: Metadata = { title: "Edit coupon" };

export default async function EditCouponPage({ params }: { params: Promise<{ id: string }> }) {
  const coupon = await getCoupon((await params).id);
  if (!coupon) notFound();

  return (
    <>
      <PageHeader title={coupon.code} />
      <CouponForm couponId={coupon.id} initialValues={fromCoupon(coupon)} usedCount={coupon.usedCount} />
    </>
  );
}
