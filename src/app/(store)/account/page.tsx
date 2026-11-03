import type { Metadata } from "next";
import Link from "next/link";
import { SignInButton } from "@clerk/nextjs";

import { Button } from "@/components/ui/button";
import { getSessionUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { orderStatusPath } from "@/lib/orders";
import { formatDate, formatPrice } from "@/lib/utils";

export const metadata: Metadata = {
  title: "My orders",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const STATUS_LABELS = {
  PENDING: "Awaiting payment",
  PROCESSING: "Being prepared",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
} as const;

export default async function AccountPage() {
  const user = await getSessionUser();

  if (!user) {
    return (
      <div className="container-page py-16 sm:py-24">
        <h1 className="font-display text-display-md">My orders</h1>
        <p className="mt-4 max-w-md text-candle-muted">Sign in to see the orders you've placed.</p>
        <SignInButton mode="modal">
          <Button className="mt-8">Sign in</Button>
        </SignInButton>
      </div>
    );
  }

  const orders = await db.order.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      orderNumber: true,
      createdAt: true,
      orderStatus: true,
      paymentStatus: true,
      totalInCents: true,
      items: { select: { quantity: true } },
    },
  });

  return (
    <div className="container-page py-10 sm:py-14">
      <h1 className="font-display text-display-md">My orders</h1>
      <p className="mt-2 text-candle-muted">{user.name ?? user.email}</p>

      {orders.length === 0 ? (
        <div className="mt-10 border border-candle-border bg-candle-surface px-6 py-16 text-center">
          <p className="font-display text-3xl">No orders yet</p>
          <Button asChild className="mt-8">
            <Link href="/shop">Browse candles</Link>
          </Button>
        </div>
      ) : (
        <ul className="mt-10 divide-y divide-candle-border border-y border-candle-border">
          {orders.map((order) => {
            const units = order.items.reduce((sum, item) => sum + item.quantity, 0);
            return (
              <li key={order.orderNumber}>
                <Link
                  href={orderStatusPath(order.orderNumber)}
                  className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2 py-5 transition-colors hover:bg-candle-surface sm:px-4"
                >
                  <div>
                    <p className="font-display text-xl">{order.orderNumber}</p>
                    <p className="text-sm text-candle-muted">
                      {formatDate(order.createdAt)} · {units} {units === 1 ? "item" : "items"}
                    </p>
                  </div>
                  <p className="text-sm text-candle-muted">
                    {order.paymentStatus === "PAID" || order.orderStatus !== "PENDING" ? STATUS_LABELS[order.orderStatus] : "Awaiting payment"}
                  </p>
                  <p className="text-sm">{formatPrice(order.totalInCents, { compact: true })}</p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
