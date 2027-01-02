import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PrintButton } from "@/components/store/print-button";
import { getAdminUser } from "@/lib/auth";
import { siteConfig } from "@/lib/config";
import { db } from "@/lib/db";
import { requireEnv } from "@/lib/env";
import { verifyOrderAccess } from "@/lib/payments/signature";
import { siteImages } from "@/lib/site-images";
import { formatDate, formatPrice } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Invoice",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

interface InvoicePageProps {
  params: Promise<{ orderNumber: string }>;
  searchParams: Promise<{ t?: string | string[] }>;
}

const first = (value: string | string[] | undefined): string | undefined => (Array.isArray(value) ? value[0] : value);

/**
 * Printable invoice. Same access rule as the order-status page: the private link token, or a signed-in admin.
 * Only paid orders that weren't cancelled get one. Plain colours on purpose: it must look the same in dark mode and on paper.
 */
export default async function InvoicePage({ params, searchParams }: InvoicePageProps) {
  const { orderNumber } = await params;
  const token = first((await searchParams).t);

  const allowed = verifyOrderAccess(orderNumber, token, requireEnv("ORDER_ACCESS_SECRET")) || (await getAdminUser()) !== null;
  if (!allowed) notFound();

  const order = await db.order.findUnique({
    where: { orderNumber },
    include: {
      shippingAddress: true,
      coupon: { select: { code: true } },
      items: { include: { variant: { select: { title: true, sku: true, product: { select: { title: true } } } } } },
    },
  });
  if (!order || order.paymentStatus !== "PAID" || order.orderStatus === "CANCELLED") notFound();

  const { legalName, businessAddress } = siteConfig.policies;
  const address = order.shippingAddress;
  const addressLines = businessAddress
    // Write the address in the env var on one line; use " | " (or a real new line) where you want a line break.
    .split(/\r?\n|\\n|\s*\|\s*/)
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <div className="min-h-screen bg-neutral-100 px-4 py-8 print:bg-white print:p-0">
      <div className="mx-auto mb-4 flex max-w-3xl items-center justify-between gap-4 print:hidden">
        <Link href="/" className="text-sm text-neutral-600 underline underline-offset-4 hover:text-neutral-900">
          Back to {siteConfig.name}
        </Link>
        <PrintButton />
      </div>

      <article className="mx-auto max-w-3xl bg-white p-8 text-neutral-900 shadow-sm sm:p-12 print:max-w-none print:p-0 print:shadow-none">
        <header className="flex flex-wrap items-start justify-between gap-6 border-b border-neutral-300 pb-8">
          <div>
            {siteImages.logo ? (
              <Image src={siteImages.logo} alt={siteConfig.name} width={600} height={180} priority className="h-14 w-auto" />
            ) : (
              <p className="font-display text-2xl font-semibold uppercase tracking-[0.3em]">{siteConfig.name}</p>
            )}
            <p className="mt-4 text-sm font-medium">{legalName}</p>
            {addressLines.length > 0 && (
              <address className="mt-1 text-sm not-italic leading-relaxed text-neutral-600">
                {addressLines.map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </address>
            )}
            <p className="mt-1 text-sm text-neutral-600">{siteConfig.supportEmail}</p>
          </div>

          <div className="text-right">
            <h1 className="text-2xl font-semibold uppercase tracking-[0.2em]">Invoice</h1>
            <dl className="mt-3 space-y-1 text-sm">
              <div className="flex justify-end gap-2">
                <dt className="text-neutral-500">Invoice no.</dt>
                <dd className="font-medium">{order.orderNumber}</dd>
              </div>
              <div className="flex justify-end gap-2">
                <dt className="text-neutral-500">Date</dt>
                <dd>{formatDate(order.createdAt)}</dd>
              </div>
              <div className="flex justify-end gap-2">
                <dt className="text-neutral-500">Payment</dt>
                <dd>Paid online ({order.paymentProvider === "STRIPE" ? "Stripe" : "Razorpay"})</dd>
              </div>
              {order.transactionId && (
                <div className="flex justify-end gap-2">
                  <dt className="text-neutral-500">Payment ID</dt>
                  <dd className="break-all">{order.transactionId}</dd>
                </div>
              )}
            </dl>
          </div>
        </header>

        <section className="grid gap-8 border-b border-neutral-300 py-8 sm:grid-cols-2" aria-label="Customer">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-500">Billed and shipped to</h2>
            <address className="mt-2 text-sm not-italic leading-relaxed">
              <span className="block font-medium">{address.fullName}</span>
              <span className="block">
                {address.street}
                {address.apartment ? `, ${address.apartment}` : ""}
              </span>
              <span className="block">
                {address.city}, {address.state} {address.postalCode}
              </span>
              <span className="block">Phone: {address.phone}</span>
              {order.guestEmail && <span className="block">{order.guestEmail}</span>}
            </address>
          </div>
        </section>

        <table className="mt-8 w-full text-sm">
          <thead>
            <tr className="border-b border-neutral-300 text-left text-xs uppercase tracking-[0.15em] text-neutral-500">
              <th className="pb-3 font-semibold">Item</th>
              <th className="pb-3 text-right font-semibold">Qty</th>
              <th className="pb-3 text-right font-semibold">Price</th>
              <th className="pb-3 text-right font-semibold">Amount</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={item.id} className="border-b border-neutral-200 align-top">
                <td className="py-3 pr-4">
                  <span className="block font-medium">{item.variant.product.title}</span>
                  <span className="block text-neutral-500">
                    {item.variant.title} · {item.variant.sku}
                  </span>
                </td>
                <td className="py-3 text-right">{item.quantity}</td>
                <td className="py-3 text-right">{formatPrice(item.priceAtSale)}</td>
                <td className="py-3 text-right">{formatPrice(item.priceAtSale * item.quantity)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <dl className="ml-auto mt-6 max-w-xs space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-neutral-500">Subtotal</dt>
            <dd>{formatPrice(order.subtotalInCents)}</dd>
          </div>
          {order.discountInCents > 0 && (
            <div className="flex justify-between">
              <dt className="text-neutral-500">Discount{order.coupon ? ` (${order.coupon.code})` : ""}</dt>
              <dd>−{formatPrice(order.discountInCents)}</dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt className="text-neutral-500">Shipping</dt>
            <dd>{order.shippingInCents === 0 ? "Free" : formatPrice(order.shippingInCents)}</dd>
          </div>
          <div className="flex justify-between border-t border-neutral-900 pt-3 text-base font-semibold">
            <dt>Total paid</dt>
            <dd>{formatPrice(order.totalInCents)}</dd>
          </div>
        </dl>

        <footer className="mt-12 border-t border-neutral-300 pt-6 text-xs leading-relaxed text-neutral-500">
          <p>The seller is not registered under GST, so no GST has been charged. Prices are in Indian rupees.</p>
          <p className="mt-1">
            Questions about this order? Write to {siteConfig.supportEmail} and quote {order.orderNumber}. Thank you for shopping with {siteConfig.name}.
          </p>
        </footer>
      </article>
    </div>
  );
}
