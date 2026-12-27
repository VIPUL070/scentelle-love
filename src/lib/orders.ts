import "server-only";

import { siteConfig } from "@/lib/config";
import { db, type TxClient } from "@/lib/db";
import { requireEnv } from "@/lib/env";
import { expireStripeCheckoutSession } from "@/lib/payments/stripe";
import { formatOrderNumber, signOrderAccess } from "@/lib/payments/signature";

/* ──────────────────────────────────────────────────────────────────────────
 * Order numbers and private links
 * ────────────────────────────────────────────────────────────────────────── */

/** Next order number, e.g. "CNDL-10001". The counter row is locked until the surrounding transaction ends. */
export async function nextOrderNumber(tx: TxClient): Promise<string> {
  const counter = await tx.counter.upsert({
    where: { key: "order" },
    create: { key: "order", value: 1 },
    update: { value: { increment: 1 } },
  });
  return formatOrderNumber(siteConfig.orderNumberPrefix, counter.value);
}

export function orderAccessToken(orderNumber: string): string {
  return signOrderAccess(orderNumber, requireEnv("ORDER_ACCESS_SECRET"));
}

/** Relative link to the private order-status page for `orderNumber`. */
export function orderStatusPath(orderNumber: string): string {
  const params = new URLSearchParams({ order: orderNumber, t: orderAccessToken(orderNumber) });
  return `/checkout/success?${params.toString()}`;
}

/* ──────────────────────────────────────────────────────────────────────────
 * Stock: reserved when the order is created, returned if it is never paid
 * ────────────────────────────────────────────────────────────────────────── */

/**
 * Return an order's reserved units to inventory, at most once (guarded by `stockReleasedAt`,
 * so two racing releases can't both add the stock back). Returns whether this call released it.
 */
export async function releaseOrderStock(tx: TxClient, orderId: string): Promise<boolean> {
  const claimed = await tx.order.updateMany({
    where: { id: orderId, stockReleasedAt: null },
    data: { stockReleasedAt: new Date() },
  });
  if (claimed.count === 0) return false;

  const items = await tx.orderItem.findMany({ where: { orderId }, select: { variantId: true, quantity: true } });
  for (const item of items) {
    await tx.productVariant.update({
      where: { id: item.variantId },
      data: { inventoryCount: { increment: item.quantity } },
    });
  }
  return true;
}

/** Cancel an order that has not been paid and return its stock. A paid order is never touched. */
export async function cancelUnpaidOrder(orderId: string, reason: string): Promise<boolean> {
  const result = await db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      select: { id: true, notes: true, paymentProvider: true, paymentId: true },
    });
    if (!order) return null;

    const cancelled = await tx.order.updateMany({
      where: { id: orderId, orderStatus: "PENDING", paymentStatus: { in: ["UNPAID", "FAILED"] } },
      data: { orderStatus: "CANCELLED", notes: [order.notes, reason].filter(Boolean).join("\n") },
    });
    if (cancelled.count === 0) return null;

    await releaseOrderStock(tx, orderId);
    return order;
  },TX_OPTIONS);

  if (result?.paymentProvider === "STRIPE" && result.paymentId) {
    await expireStripeCheckoutSession(result.paymentId);
  }
  return result !== null;
}

/**
 * Cancel unpaid orders whose hold has run out. Runs before every checkout and from the cron route.
 * Returns how many orders were released.
 */
export async function releaseExpiredReservations(limit = 50): Promise<number> {
  const expired = await db.order.findMany({
    where: {
      orderStatus: "PENDING",
      paymentStatus: { in: ["UNPAID", "FAILED"] },
      stockReleasedAt: null,
      reservationExpiresAt: { lt: new Date() },
    },
    select: { id: true },
    take: limit,
  });

  let released = 0;
  for (const { id } of expired) {
    if (await cancelUnpaidOrder(id, "Payment not completed in time: order cancelled and stock returned.")) released += 1;
  }
  return released;
}

/* ──────────────────────────────────────────────────────────────────────────
 * Payment confirmation (shared by the browser callback and both webhooks)
 * ────────────────────────────────────────────────────────────────────────── */

export type MarkPaidOutcome =
  | { status: "paid"; orderNumber: string }
  | { status: "already_paid"; orderNumber: string }
  /** Paid after the hold expired and the stock was gone: money taken, order cancelled, refund needed. */
  | { status: "paid_needs_refund"; orderNumber: string }
  | { status: "amount_mismatch"; orderNumber: string }
  | { status: "not_found" };

export interface MarkPaidInput {
  /** Find the order by our number or by the gateway order / session id stored in `paymentId`. */
  match: { orderNumber: string } | { gatewayOrderId: string };
  /** The gateway's payment id (Razorpay pay_…, Stripe pi_…). */
  transactionId: string | null;
  /**
   * What the gateway says was charged. Omit only when the caller already proved the amount
   * (the Razorpay callback signature binds the payment to an order we created at our own total).
   */
  charged?: { amountInCents: number; currency: string };
}

/**
 * Mark an order paid, exactly once. Safe to call any number of times and from several places at
 * once (browser callback, webhook, webhook retry): the first caller flips the status, the rest see
 * `already_paid`. Everything happens in one transaction.
 */
const TX_OPTIONS = { maxWait: 10_000, timeout: 20_000 } as const;
export async function markOrderPaid(input: MarkPaidInput): Promise<MarkPaidOutcome> {
  return db.$transaction(async (tx) => {
    const order = await tx.order.findFirst({
      where: "orderNumber" in input.match ? { orderNumber: input.match.orderNumber } : { paymentId: input.match.gatewayOrderId },
      include: { items: { select: { variantId: true, quantity: true } } },
    });
    if (!order) return { status: "not_found" } as const;
    if (order.paymentStatus === "PAID") return { status: "already_paid", orderNumber: order.orderNumber } as const;

    if (
      input.charged &&
      (input.charged.amountInCents !== order.totalInCents || input.charged.currency.toUpperCase() !== siteConfig.currency)
    ) {
      await tx.order.update({
        where: { id: order.id },
        data: {
          notes: [
            order.notes,
            `Payment ${input.transactionId ?? ""} reported ${input.charged.amountInCents} ${input.charged.currency} but the order total is ${order.totalInCents} ${siteConfig.currency}. Not marked paid: check the gateway dashboard.`,
          ]
            .filter(Boolean)
            .join("\n"),
        },
      });
      return { status: "amount_mismatch", orderNumber: order.orderNumber } as const;
    }

    // The claim: only one concurrent caller gets count 1 (the other waits on the row lock, then sees PAID).
    const claimed = await tx.order.updateMany({
      where: { id: order.id, paymentStatus: { not: "PAID" } },
      data: { paymentStatus: "PAID", transactionId: input.transactionId },
    });
    if (claimed.count === 0) return { status: "already_paid", orderNumber: order.orderNumber } as const;

    let status: "paid" | "paid_needs_refund" = "paid";

    if (order.stockReleasedAt) {
      // Paid after the hold expired: the stock went back on the shelf. Take it again if it is still there.
      const taken: { variantId: string; quantity: number }[] = [];
      let allTaken = true;
      for (const item of order.items) {
        const result = await tx.productVariant.updateMany({
          where: { id: item.variantId, inventoryCount: { gte: item.quantity } },
          data: { inventoryCount: { decrement: item.quantity } },
        });
        if (result.count === 0) {
          allTaken = false;
          break;
        }
        taken.push(item);
      }

      if (allTaken) {
        await tx.order.update({
          where: { id: order.id },
          data: { orderStatus: "PROCESSING", stockReleasedAt: null },
        });
      } else {
        for (const item of taken) {
          await tx.productVariant.update({
            where: { id: item.variantId },
            data: { inventoryCount: { increment: item.quantity } },
          });
        }
        status = "paid_needs_refund";
        await tx.order.update({
          where: { id: order.id },
          data: {
            orderStatus: "CANCELLED",
            notes: [order.notes, "REFUND NEEDED: payment arrived after the stock hold expired and the items sold out."]
              .filter(Boolean)
              .join("\n"),
          },
        });
        console.error(`[orders] ${order.orderNumber} was paid after its stock hold expired and stock is gone: refund needed.`);
      }
    } else {
      await tx.order.update({ where: { id: order.id }, data: { orderStatus: "PROCESSING" } });
    }

    if (status === "paid" && order.couponId) {
      await tx.coupon.update({ where: { id: order.couponId }, data: { usedCount: { increment: 1 } } });
    }

    return { status, orderNumber: order.orderNumber } as const;
  },TX_OPTIONS);
}

/** A failed payment attempt. The customer can still retry on the same gateway order, so stock stays held. */
export async function markPaymentFailed(gatewayOrderId: string): Promise<void> {
  await db.order.updateMany({
    where: { paymentId: gatewayOrderId, paymentStatus: "UNPAID", orderStatus: "PENDING" },
    data: { paymentStatus: "FAILED" },
  });
}
