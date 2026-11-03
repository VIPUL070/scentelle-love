"use server";

import type { Coupon } from "@prisma/client";

import { ActionError, handleActionError, ok, type ActionResult } from "@/lib/action-result";
import { getSessionUser } from "@/lib/auth";
import { siteConfig } from "@/lib/config";
import { checkCouponEligibility, toCouponRule } from "@/lib/coupons";
import { db } from "@/lib/db";
import { requireEnv } from "@/lib/env";
import { sendOrderConfirmationEmail } from "@/lib/order-emails";
import {
  cancelUnpaidOrder,
  markOrderPaid,
  nextOrderNumber,
  orderStatusPath,
  releaseExpiredReservations,
} from "@/lib/orders";
import { availableProviders } from "@/lib/payments";
import { createRazorpayOrder } from "@/lib/payments/razorpay";
import { verifyRazorpayPaymentSignature } from "@/lib/payments/signature";
import { createStripeCheckoutSession } from "@/lib/payments/stripe";
import { calculateTotals } from "@/lib/pricing";
import { absoluteUrl } from "@/lib/utils";
import { checkoutSchema, type CheckoutFormInput } from "@/lib/validations/checkout";

export type CheckoutLaunch =
  | {
    provider: "RAZORPAY";
    orderNumber: string;
    /** Where to send the customer once the payment is confirmed. */
    nextPath: string;
    razorpay: {
      keyId: string;
      gatewayOrderId: string;
      amountInCents: number;
      currency: string;
      name: string;
      description: string;
      prefill: { name: string; email: string; contact: string };
    };
  }
  | { provider: "STRIPE"; orderNumber: string; redirectUrl: string };

/**
 * Turn a cart into an unpaid order and start the payment.
 *
 * The browser only supplies *which* variants and *how many*. Prices, stock, shipping and the coupon
 * are all recomputed here from the database, the units are reserved in the same transaction that
 * creates the order, and only then is the gateway called.
 */
export async function createCheckout(input: CheckoutFormInput): Promise<ActionResult<CheckoutLaunch>> {
  let orderId: string | null = null;
  try {
    const data = checkoutSchema.parse(input);

    if (!availableProviders().includes(data.paymentProvider)) {
      throw new ActionError("That payment method isn't available right now. Please choose another.");
    }

    // Free up stock held by abandoned checkouts before we try to reserve ours.
    await releaseExpiredReservations().catch((error) => console.error("[checkout] sweep failed", error));

    const variants = await db.productVariant.findMany({
      where: { id: { in: data.items.map((item) => item.variantId) }, product: { isArchived: false } },
      include: { product: { select: { title: true } } },
    });
    const variantById = new Map(variants.map((variant) => [variant.id, variant]));

    const lines = data.items.map((item) => {
      const variant = variantById.get(item.variantId);
      if (!variant) throw new ActionError("An item in your cart is no longer available. Please review your cart.");
      if (variant.inventoryCount < item.quantity) {
        throw new ActionError(
          variant.inventoryCount <= 0
            ? `${variant.product.title} just sold out. Please remove it from your cart.`
            : `${variant.product.title} only has ${variant.inventoryCount} left. Please lower the quantity.`,
        );
      }
      return { variant, quantity: item.quantity, priceInCents: variant.priceInCents };
    });

    const subtotal = lines.reduce((sum, line) => sum + line.priceInCents * line.quantity, 0);

    let coupon: Coupon | null = null;
    if (data.couponCode) {
      coupon = await db.coupon.findUnique({ where: { code: data.couponCode } });
      const problem = checkCouponEligibility(coupon, subtotal);
      if (problem || !coupon) throw new ActionError(problem ?? "That code isn't valid.");
    }

    const totals = calculateTotals(lines, coupon ? toCouponRule(coupon) : null);
    if (totals.totalInCents <= 0) throw new ActionError("This order total is too low to process.");

    const user = await getSessionUser();
    const reservationExpiresAt = new Date(Date.now() + siteConfig.reservationMinutes * 60_000);
    const { shippingAddress } = data;

    const order = await db.$transaction(
      async (tx) => {
        // Reserve the stock. The guarded update only succeeds while enough units remain, so two
        // customers can never both take the last candle.
        for (const line of lines) {
          const reserved = await tx.productVariant.updateMany({
            where: { id: line.variant.id, inventoryCount: { gte: line.quantity } },
            data: { inventoryCount: { decrement: line.quantity } },
          });
          if (reserved.count === 0) {
            throw new ActionError(`${line.variant.product.title} just sold out. Please review your cart.`);
          }
        }

        const orderNumber = await nextOrderNumber(tx);

        let isFirstSavedAddress = false;
        if (user && data.saveAddress) {
          isFirstSavedAddress = (await tx.address.count({ where: { userId: user.id } })) === 0;
        }

        const address = await tx.address.create({
          data: {
            userId: user && data.saveAddress ? user.id : null,
            isDefault: isFirstSavedAddress,
            fullName: shippingAddress.fullName,
            phone: shippingAddress.phone,
            street: shippingAddress.street,
            apartment: shippingAddress.apartment ?? null,
            city: shippingAddress.city,
            state: shippingAddress.state,
            postalCode: shippingAddress.postalCode,
            country: shippingAddress.country,
          },
          select: { id: true },
        });

        return tx.order.create({
          data: {
            orderNumber,
            userId: user?.id ?? null,
            guestEmail: data.email,
            shippingAddressId: address.id,
            items: {
              create: lines.map((line) => ({
                variantId: line.variant.id,
                quantity: line.quantity,
                priceAtSale: line.priceInCents,
              })),
            },
            subtotalInCents: totals.subtotalInCents,
            discountInCents: totals.discountInCents,
            shippingInCents: totals.shippingInCents,
            totalInCents: totals.totalInCents,
            couponId: coupon?.id ?? null,
            paymentProvider: data.paymentProvider,
            notes: data.notes ?? null,
            reservationExpiresAt,
          },
          select: { id: true, orderNumber: true },
        });
      },
      { timeout: 15_000 },
    );
    orderId = order.id;

    // Gateway call happens after the order exists, so the gateway order can reference its number.
    if (data.paymentProvider === "RAZORPAY") {
      const gatewayOrder = await createRazorpayOrder({ amountInCents: totals.totalInCents, receipt: order.orderNumber });
      await db.order.update({ where: { id: order.id }, data: { paymentId: gatewayOrder.id } });

      return ok({
        provider: "RAZORPAY",
        orderNumber: order.orderNumber,
        nextPath: orderStatusPath(order.orderNumber),
        razorpay: {
          keyId: requireEnv("RAZORPAY_KEY_ID"),
          gatewayOrderId: gatewayOrder.id,
          amountInCents: gatewayOrder.amount,
          currency: gatewayOrder.currency,
          name: siteConfig.name,
          description: `Order ${order.orderNumber}`,
          prefill: { name: shippingAddress.fullName, email: data.email, contact: shippingAddress.phone },
        },
      });
    }

    const session = await createStripeCheckoutSession({
      orderNumber: order.orderNumber,
      amountInCents: totals.totalInCents,
      email: data.email,
      successUrl: absoluteUrl(orderStatusPath(order.orderNumber)),
      cancelUrl: absoluteUrl("/checkout?cancelled=1"),
      expiresAt: reservationExpiresAt,
    });
    await db.order.update({ where: { id: order.id }, data: { paymentId: session.id } });
    return ok({ provider: "STRIPE", orderNumber: order.orderNumber, redirectUrl: session.url });
  } catch (error) {
    // The order exists but the gateway refused it: cancel it so the stock isn't held for nothing.
    if (orderId) {
      await cancelUnpaidOrder(orderId, "Could not start the payment with the gateway.").catch((cancelError) =>
        console.error("[checkout] cancel after gateway failure failed", cancelError),
      );
      if (!(error instanceof ActionError)) {
        console.error("[createCheckout] gateway error", error);
        return { success: false, error: "We couldn't start the payment. You haven't been charged. Please try again." };
      }
    }
    return handleActionError(error, "createCheckout");
  }
}

export interface RazorpayCallbackInput {
  orderNumber: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}

/**
 * Called by the browser right after Razorpay's popup reports success, so the customer sees
 * "paid" immediately. The signature proves the payment is real; the webhook does the same job
 * and whichever arrives first wins (markOrderPaid is idempotent).
 */
export async function confirmRazorpayPayment(input: RazorpayCallbackInput): Promise<ActionResult<{ nextPath: string }>> {
  try {
    const valid = verifyRazorpayPaymentSignature(
      { orderId: input.razorpayOrderId, paymentId: input.razorpayPaymentId, signature: input.razorpaySignature },
      requireEnv("RAZORPAY_KEY_SECRET"),
    );
    if (!valid) throw new ActionError("We couldn't verify that payment. If money was taken, it will be matched to your order automatically.");

    const order = await db.order.findUnique({
      where: { orderNumber: input.orderNumber },
      select: { orderNumber: true, paymentId: true },
    });
    if (!order || order.paymentId !== input.razorpayOrderId) {
      throw new ActionError("That payment doesn't match this order.");
    }

    const outcome = await markOrderPaid({
      match: { orderNumber: order.orderNumber },
      transactionId: input.razorpayPaymentId,
    });
    if (outcome.status === "not_found") throw new ActionError("We couldn't find that order.");
    // Only the caller that actually flipped the order to paid gets "paid": the email goes out once.
    if (outcome.status === "paid") await sendOrderConfirmationEmail(outcome.orderNumber);

    return ok({ nextPath: orderStatusPath(order.orderNumber) });
  } catch (error) {
    return handleActionError(error, "confirmRazorpayPayment");
  }
}
