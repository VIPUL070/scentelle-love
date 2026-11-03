import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader, TableWrap, td, th } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { getCoupons } from "@/lib/queries/admin";
import { formatDate, formatPrice } from "@/lib/utils";

export const metadata: Metadata = { title: "Coupons" };

export default async function AdminCouponsPage() {
  const coupons = await getCoupons();
  const now = Date.now();

  return (
    <>
      <PageHeader
        title="Coupons"
        actions={
          <Button asChild>
            <Link href="/admin/coupons/new">Add coupon</Link>
          </Button>
        }
      />
      {coupons.length === 0 ? (
        <p className="border border-candle-border px-5 py-14 text-center text-candle-muted">No coupons yet.</p>
      ) : (
        <TableWrap>
          <table className="w-full min-w-[40rem] border-collapse">
            <thead>
              <tr>
                <th className={th}>Code</th>
                <th className={th}>Discount</th>
                <th className={th}>Minimum</th>
                <th className={th}>Used</th>
                <th className={th}>Expires</th>
                <th className={th}>Status</th>
              </tr>
            </thead>
            <tbody>
              {coupons.map((coupon) => {
                const expired = coupon.expiresAt !== null && coupon.expiresAt.getTime() <= now;
                const full = coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses;
                const status = !coupon.isActive ? "Off" : expired ? "Expired" : full ? "Used up" : "Active";
                return (
                  <tr key={coupon.id} className="hover:bg-candle-surface/60">
                    <td className={td}>
                      <Link href={`/admin/coupons/${coupon.id}`} className="font-medium underline underline-offset-4">
                        {coupon.code}
                      </Link>
                    </td>
                    <td className={td}>{coupon.discountPercent !== null ? `${coupon.discountPercent}% off` : `${formatPrice(coupon.discountAmount ?? 0, { compact: true })} off`}</td>
                    <td className={td}>{coupon.minOrderValue > 0 ? formatPrice(coupon.minOrderValue, { compact: true }) : "None"}</td>
                    <td className={td}>
                      {coupon.usedCount}
                      {coupon.maxUses !== null ? ` / ${coupon.maxUses}` : ""}
                    </td>
                    <td className={td}>{coupon.expiresAt ? formatDate(coupon.expiresAt) : "Never"}</td>
                    <td className={td}>{status}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </TableWrap>
      )}
    </>
  );
}
