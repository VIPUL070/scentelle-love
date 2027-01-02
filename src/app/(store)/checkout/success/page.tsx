import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AutoRefresh, ClearCartOnMount } from "@/components/store/order-status-effects";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/lib/config";
import { db } from "@/lib/db";
import { requireEnv } from "@/lib/env";
import { verifyOrderAccess } from "@/lib/payments/signature";
import { formatDateTime, formatPrice } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Your order",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

interface SuccessPageProps {
  searchParams: Promise<{ order?: string | string[]; t?: string | string[] }>;
}

const first = (value: string | string[] | undefined): string | undefined => (Array.isArray(value) ? value[0] : value);

export default async function OrderStatusPage({ searchParams }: SuccessPageProps) {
  const params = await searchParams;
  const orderNumber = first(params.order);
  const token = first(params.t);

  // The link itself is the credential: order numbers are sequential, the token is not guessable.
  if (!orderNumber || !verifyOrderAccess(orderNumber, token, requireEnv("ORDER_ACCESS_SECRET"))) notFound();

  const order = await db.order.findUnique({
    where: { orderNumber },
    include: {
      shippingAddress: true,
      items: { include: { variant: { select: { title: true, images: true, product: { select: { title: true, slug: true } } } } } },
    },
  });
  if (!order) notFound();

  const isPaid = order.paymentStatus === "PAID";
  const needsRefund = isPaid && order.orderStatus === "CANCELLED";
  const isCancelled = !isPaid && order.orderStatus === "CANCELLED";
  const isConfirming = !isPaid && !isCancelled;

  const heading = needsRefund
    ? "We received your payment, but the items sold out"
    : isPaid
      ? "Thank you, your order is confirmed"
      : isCancelled
        ? "This order wasn't completed"
        : "Confirming your payment";

  const message = needsRefund
    ? `Another order took the last units while your payment was processing. We'll refund ${formatPrice(order.totalInCents, { compact: true })} to your original payment method. Questions? Write to ${siteConfig.supportEmail}.`
    : isPaid
      ? `We've sent the details to ${order.guestEmail ?? "your email"}. We'll email you again when it ships.`
      : isCancelled
        ? "The payment wasn't completed in time, so the items were released. Nothing was charged. You can start again from your cart."
        : "This usually takes a few seconds. This page updates by itself, so you can leave it open.";

  return (
    <div className="container-page py-12 sm:py-20">
      {!isCancelled && <ClearCartOnMount />}
      {isConfirming && <AutoRefresh />}

      <div className="max-w-2xl">
        <p className="text-sm text-candle-muted">Order {order.orderNumber}</p>
        <h1 className="mt-2 font-display text-display-md" role="status">
          {heading}
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-candle-muted">{message}</p>
      </div>

      <div className="mt-12 grid gap-12 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section aria-labelledby="items-heading">
          <h2 id="items-heading" className="font-display text-2xl">
            Items
          </h2>
          <ul className="mt-4 divide-y divide-candle-border border-y border-candle-border">
            {order.items.map((item) => {
              const image = item.variant.images[0];
              return (
                <li key={item.id} className="flex gap-4 py-4">
                  <div className="relative size-20 shrink-0 bg-candle-surface">
                    {image && <Image src={image} alt="" fill sizes="80px" className="object-cover" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link href={`/shop/${item.variant.product.slug}`} className="font-display text-lg hover:text-candle-accent-hover">
                      {item.variant.product.title}
                    </Link>
                    <p className="text-sm text-candle-muted">
                      {item.variant.title} · Qty {item.quantity}
                    </p>
                  </div>
                  <p className="text-sm">{formatPrice(item.priceAtSale * item.quantity, { compact: true })}</p>
                </li>
              );
            })}
          </ul>
        </section>

        <aside className="space-y-8">
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-candle-muted">Subtotal</dt>
              <dd>{formatPrice(order.subtotalInCents, { compact: true })}</dd>
            </div>
            {order.discountInCents > 0 && (
              <div className="flex justify-between">
                <dt className="text-candle-muted">Discount</dt>
                <dd>−{formatPrice(order.discountInCents, { compact: true })}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-candle-muted">Shipping</dt>
              <dd>{order.shippingInCents === 0 ? "Free" : formatPrice(order.shippingInCents, { compact: true })}</dd>
            </div>
            <div className="flex justify-between border-t border-candle-border pt-3 text-base font-medium">
              <dt>Total</dt>
              <dd>{formatPrice(order.totalInCents, { compact: true })}</dd>
            </div>
          </dl>

          <div className="text-sm">
            <h2 className="font-display text-xl">Shipping to</h2>
            <address className="mt-2 not-italic leading-relaxed text-candle-muted">
              {order.shippingAddress.fullName}
              <br />
              {order.shippingAddress.street}
              {order.shippingAddress.apartment ? `, ${order.shippingAddress.apartment}` : ""}
              <br />
              {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.postalCode}
              <br />
              {order.shippingAddress.phone}
            </address>
            <p className="mt-4 text-candle-muted">Placed {formatDateTime(order.createdAt)}</p>
          </div>

          {isPaid && !needsRefund && (
            <p>
              <Link
                href={`/invoice/${order.orderNumber}?t=${token}`}
                className="text-sm underline underline-offset-4 hover:text-candle-accent-hover"
              >
                View / download invoice
              </Link>
            </p>
          )}

          <Button asChild variant={isPaid ? "primary" : "outline"}>
            <Link href={isCancelled ? "/cart" : "/shop"}>{isCancelled ? "Back to cart" : "Keep shopping"}</Link>
          </Button>
        </aside>
      </div>
    </div>
  );
}
