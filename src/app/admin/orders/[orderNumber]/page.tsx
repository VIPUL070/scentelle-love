import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { OrderActions } from "@/components/admin/order-actions";
import { StatusPill } from "@/components/admin/ui";
import { needsRefund } from "@/lib/order-transitions";
import { orderAccessToken } from "@/lib/orders";
import { getOrderDetail } from "@/lib/queries/admin";
import { formatDateTime, formatPrice } from "@/lib/utils";

interface Props {
  params: Promise<{ orderNumber: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await params).orderNumber };
}

export default async function AdminOrderPage({ params }: Props) {
  const { orderNumber } = await params;
  const order = await getOrderDetail(orderNumber);
  if (!order) notFound();

  const address = order.shippingAddress;

  return (
    <>
      <p className="mb-4 text-sm">
        <Link href="/admin/orders" className="text-candle-muted underline underline-offset-4 hover:text-candle-primary">
          All orders
        </Link>
      </p>
      <header className="mb-8 flex flex-wrap items-center gap-4">
        <h1 className="font-display text-display-md">{order.orderNumber}</h1>
        <StatusPill status={order.orderStatus} />
        <StatusPill status={order.paymentStatus} />
        <p className="w-full text-sm text-candle-muted">
          Placed {formatDateTime(order.createdAt)}
          {order.paymentStatus === "PAID" && order.orderStatus !== "CANCELLED" && (
            <>
              {" · "}
              <Link
                href={`/invoice/${order.orderNumber}?t=${orderAccessToken(order.orderNumber)}`}
                target="_blank"
                className="underline underline-offset-4 hover:text-candle-primary"
              >
                Invoice
              </Link>
            </>
          )}
        </p>
      </header>

      {needsRefund(order) && (
        <p role="status" className="mb-8 border border-candle-accent bg-candle-surface px-5 py-4 text-sm">
          This order was paid but cancelled. Refund {formatPrice(order.totalInCents, { compact: true })} to the customer in the {order.paymentProvider.toLowerCase()} dashboard, then mark it refunded.
        </p>
      )}

      <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-10">
          <section aria-labelledby="items">
            <h2 id="items" className="mb-4 font-display text-2xl">
              Items
            </h2>
            <ul className="divide-y divide-candle-border border-y border-candle-border">
              {order.items.map((item) => {
                const image = item.variant.images[0];
                return (
                  <li key={item.id} className="flex gap-4 py-4">
                    <div className="relative size-16 shrink-0 bg-candle-surface">{image && <Image src={image} alt="" fill sizes="64px" className="object-cover" />}</div>
                    <div className="min-w-0 flex-1 text-sm">
                      <p className="font-medium">{item.variant.product.title}</p>
                      <p className="text-candle-muted">
                        {item.variant.title} · SKU {item.variant.sku}
                      </p>
                    </div>
                    <p className="text-sm text-candle-muted">
                      {item.quantity} × {formatPrice(item.priceAtSale, { compact: true })}
                    </p>
                    <p className="w-24 text-right text-sm">{formatPrice(item.priceAtSale * item.quantity, { compact: true })}</p>
                  </li>
                );
              })}
            </ul>
            <dl className="ml-auto mt-4 max-w-xs space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-candle-muted">Subtotal</dt>
                <dd>{formatPrice(order.subtotalInCents, { compact: true })}</dd>
              </div>
              {order.discountInCents > 0 && (
                <div className="flex justify-between">
                  <dt className="text-candle-muted">Discount{order.coupon ? ` (${order.coupon.code})` : ""}</dt>
                  <dd>−{formatPrice(order.discountInCents, { compact: true })}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-candle-muted">Shipping</dt>
                <dd>{order.shippingInCents === 0 ? "Free" : formatPrice(order.shippingInCents, { compact: true })}</dd>
              </div>
              <div className="flex justify-between border-t border-candle-border pt-2 text-base font-medium">
                <dt>Total</dt>
                <dd>{formatPrice(order.totalInCents, { compact: true })}</dd>
              </div>
            </dl>
          </section>

          <section aria-labelledby="customer" className="grid gap-8 sm:grid-cols-2">
            <div>
              <h2 id="customer" className="mb-3 font-display text-2xl">
                Ship to
              </h2>
              <address className="text-sm not-italic leading-relaxed">
                {address.fullName}
                <br />
                {address.street}
                {address.apartment ? `, ${address.apartment}` : ""}
                <br />
                {address.city}, {address.state} {address.postalCode}
                <br />
                <a href={`tel:+91${address.phone}`} className="underline underline-offset-4">
                  {address.phone}
                </a>
              </address>
              <p className="mt-2 text-sm">
                <a href={`mailto:${order.guestEmail ?? ""}`} className="underline underline-offset-4">
                  {order.guestEmail}
                </a>
              </p>
            </div>
            <div>
              <h2 className="mb-3 font-display text-2xl">Payment</h2>
              <dl className="space-y-1 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-candle-muted">Provider</dt>
                  <dd>{order.paymentProvider.toLowerCase()}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-candle-muted">Gateway order</dt>
                  <dd className="truncate">{order.paymentId ?? "—"}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-candle-muted">Payment id</dt>
                  <dd className="truncate">{order.transactionId ?? "—"}</dd>
                </div>
              </dl>
            </div>
          </section>

          {(order.notes || order.trackingNumber) && (
            <section aria-labelledby="notes">
              <h2 id="notes" className="mb-3 font-display text-2xl">
                Notes
              </h2>
              {order.trackingNumber && (
                <p className="mb-3 text-sm">
                  {order.carrierName}: <span className="font-medium">{order.trackingNumber}</span>
                </p>
              )}
              {order.notes && <p className="whitespace-pre-line text-sm leading-relaxed text-candle-muted">{order.notes}</p>}
            </section>
          )}
        </div>

        <aside aria-label="Fulfilment" className="h-fit border border-candle-border bg-candle-surface p-6">
          <h2 className="mb-4 font-display text-2xl">Fulfilment</h2>
          <OrderActions
            orderId={order.id}
            orderStatus={order.orderStatus}
            paymentStatus={order.paymentStatus}
            carrierName={order.carrierName}
            trackingNumber={order.trackingNumber}
          />
        </aside>
      </div>
    </>
  );
}
