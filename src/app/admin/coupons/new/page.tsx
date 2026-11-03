import type { Metadata } from "next";

import { CouponForm } from "@/components/admin/coupon-form";
import { PageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Add coupon" };

export default function NewCouponPage() {
  return (
    <>
      <PageHeader title="Add coupon" />
      <CouponForm />
    </>
  );
}
