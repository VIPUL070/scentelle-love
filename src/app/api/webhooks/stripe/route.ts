import type { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";

import { db } from "@/lib/db";
import { optionalEnv } from "@/lib/env";
import { sendOrderConfirmationEmail } from "@/lib/order-emails";
import { cancelUnpaidOrder, markOrderPaid, markPaymentFailed } from "@/lib/orders";
import { verifyStripeWebhookSignature } from "@/lib/payments/signature";
import { processWebhookOnce } from "@/lib/webhook-events";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const eventSchema = z.object({
  id: z.string(),
  type: z.string(),
  data: z.object({
    object: z
      .object({
        id: z.string(),
        payment_status: z.string().optional(),
        payment_intent: z.string().nullable().optional(),
        amount_total: z.number().nullable().optional(),
        currency: z.string().nullable().optional(),
        client_reference_id: z.string().nullable().optional(),
        metadata: z.record(z.string()).nullable().optional(),
      })
      .passthrough(),
  }),
});

/**
 * Stripe → us. Subscribe to `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
 * `checkout.session.async_payment_failed` and `checkout.session.expired`, and use that endpoint's signing
 * secret as STRIPE_WEBHOOK_SECRET.
 */
export async function POST(request: Request) {
  const secret = optionalEnv("STRIPE_WEBHOOK_SECRET");
  if (!secret) {
    console.error("[stripe webhook] STRIPE_WEBHOOK_SECRET is not set");
    return NextResponse.json({ error: "Webhook not configured." }, { status: 503 });
  }

  const rawBody = await request.text();
  if (!verifyStripeWebhookSignature(rawBody, request.headers.get("stripe-signature"), secret)) {
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  let json: unknown;
  try {
    json = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }
  const parsed = eventSchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ received: true, ignored: true });

  const { id, type, data } = parsed.data;
  const session = data.object;
  const orderNumber = session.metadata?.order_number ?? session.client_reference_id ?? null;

  try {
    const result = await processWebhookOnce(
      { id: `stripe:${id}`, type, payload: json as Prisma.InputJsonValue },
      async () => {
        if (!orderNumber) return;

        if (
          (type === "checkout.session.completed" && session.payment_status === "paid") ||
          type === "checkout.session.async_payment_succeeded"
        ) {
          const outcome = await markOrderPaid({
            match: { orderNumber },
            transactionId: session.payment_intent ?? null,
            charged:
              session.amount_total != null && session.currency
                ? { amountInCents: session.amount_total, currency: session.currency }
                : undefined,
          });
          if (outcome.status === "not_found") console.error(`[stripe webhook] no order ${orderNumber}`);
          else if (outcome.status === "paid") await sendOrderConfirmationEmail(outcome.orderNumber);
        } else if (type === "checkout.session.async_payment_failed") {
          await markPaymentFailed(session.id);
        } else if (type === "checkout.session.expired") {
          const order = await db.order.findUnique({ where: { orderNumber }, select: { id: true } });
          if (order) await cancelUnpaidOrder(order.id, "Stripe checkout session expired.");
        }
      },
    );
    return NextResponse.json({ received: true, result });
  } catch (error) {
    console.error("[stripe webhook] handler failed", error);
    return NextResponse.json({ error: "Processing failed." }, { status: 500 });
  }
}
