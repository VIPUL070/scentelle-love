import { createHash } from "node:crypto";

import type { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";

import { optionalEnv } from "@/lib/env";
import { sendOrderConfirmationEmail } from "@/lib/order-emails";
import { markOrderPaid, markPaymentFailed } from "@/lib/orders";
import { verifyRazorpayWebhookSignature } from "@/lib/payments/signature";
import { processWebhookOnce } from "@/lib/webhook-events";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const paymentEntity = z.object({
  id: z.string(),
  order_id: z.string().nullable().optional(),
  amount: z.number(),
  currency: z.string(),
});

const eventSchema = z.object({
  event: z.string(),
  payload: z
    .object({
      payment: z.object({ entity: paymentEntity }).optional(),
    })
    .passthrough(),
});

/**
 * Razorpay → us. Configure in the dashboard (Settings → Webhooks) with the events
 * `payment.captured`, `order.paid` and `payment.failed`, and the same secret as RAZORPAY_WEBHOOK_SECRET.
 */
export async function POST(request: Request) {
  const secret = optionalEnv("RAZORPAY_WEBHOOK_SECRET");
  if (!secret) {
    console.error("[razorpay webhook] RAZORPAY_WEBHOOK_SECRET is not set");
    return NextResponse.json({ error: "Webhook not configured." }, { status: 503 });
  }

  // The signature covers the exact bytes Razorpay sent: read the raw text, parse afterwards.
  const rawBody = await request.text();
  if (!verifyRazorpayWebhookSignature(rawBody, request.headers.get("x-razorpay-signature"), secret)) {
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  let json: unknown;
  try {
    json = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }
  const parsed = eventSchema.safeParse(json);
  if (!parsed.success) {
    // Signed but not an event we understand (e.g. a different payload shape): acknowledge so it isn't retried.
    return NextResponse.json({ received: true, ignored: true });
  }
  const { event, payload } = parsed.data;

  const eventId =
    request.headers.get("x-razorpay-event-id") ?? `body-${createHash("sha256").update(rawBody).digest("hex")}`;

  try {
    const result = await processWebhookOnce(
      { id: `razorpay:${eventId}`, type: event, payload: json as Prisma.InputJsonValue },
      async () => {
        const payment = payload.payment?.entity;
        if (!payment?.order_id) return;

        if (event === "payment.captured" || event === "order.paid") {
          const outcome = await markOrderPaid({
            match: { gatewayOrderId: payment.order_id },
            transactionId: payment.id,
            charged: { amountInCents: payment.amount, currency: payment.currency },
          });
          if (outcome.status === "not_found") {
            console.error(`[razorpay webhook] no order for gateway order ${payment.order_id}`);
          } else if (outcome.status === "paid") {
            await sendOrderConfirmationEmail(outcome.orderNumber);
          }
        } else if (event === "payment.failed") {
          await markPaymentFailed(payment.order_id);
        }
      },
    );
    return NextResponse.json({ received: true, result });
  } catch (error) {
    console.error("[razorpay webhook] handler failed", error);
    // 500 → Razorpay retries with the same event id.
    return NextResponse.json({ error: "Processing failed." }, { status: 500 });
  }
}
