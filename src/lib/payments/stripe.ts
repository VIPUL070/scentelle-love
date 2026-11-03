import "server-only";

import { optionalEnv, requireEnv } from "@/lib/env";
import { siteConfig } from "@/lib/config";

export function isStripeConfigured(): boolean {
  return !!optionalEnv("STRIPE_SECRET_KEY");
}

export interface StripeCheckoutSession {
  id: string;
  url: string;
}

async function stripeRequest(path: string, body: URLSearchParams | null, idempotencyKey?: string): Promise<unknown> {
  const response = await fetch(`https://api.stripe.com/v1${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${requireEnv("STRIPE_SECRET_KEY")}`,
      "Content-Type": "application/x-www-form-urlencoded",
      ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
    },
    body: body ?? undefined,
    cache: "no-store",
  });

  if (!response.ok) {
    console.error("[stripe] request failed", path, response.status, await response.text().catch(() => ""));
    throw new Error("Stripe request failed.");
  }
  return response.json();
}

/** Hosted Stripe Checkout for one order. One line item carries the final total (items + shipping − discount). */
export async function createStripeCheckoutSession(params: {
  orderNumber: string;
  amountInCents: number;
  email: string;
  successUrl: string;
  cancelUrl: string;
  expiresAt: Date;
}): Promise<StripeCheckoutSession> {
  const form = new URLSearchParams();
  form.set("mode", "payment");
  form.set("success_url", params.successUrl);
  form.set("cancel_url", params.cancelUrl);
  form.set("customer_email", params.email);
  form.set("client_reference_id", params.orderNumber);
  form.set("expires_at", String(Math.floor(params.expiresAt.getTime() / 1000)));
  form.set("metadata[order_number]", params.orderNumber);
  form.set("payment_intent_data[metadata][order_number]", params.orderNumber);
  form.set("line_items[0][quantity]", "1");
  form.set("line_items[0][price_data][currency]", siteConfig.currency.toLowerCase());
  form.set("line_items[0][price_data][unit_amount]", String(params.amountInCents));
  form.set("line_items[0][price_data][product_data][name]", `${siteConfig.name} order ${params.orderNumber}`);

  const body = (await stripeRequest("/checkout/sessions", form, `checkout-${params.orderNumber}`)) as {
    id?: unknown;
    url?: unknown;
  };
  if (typeof body.id !== "string" || typeof body.url !== "string") {
    throw new Error("Stripe returned an unexpected response.");
  }
  return { id: body.id, url: body.url };
}

/** Best effort: stop a released order's Stripe page from taking a late payment. Errors are ignored. */
export async function expireStripeCheckoutSession(sessionId: string): Promise<void> {
  try {
    await stripeRequest(`/checkout/sessions/${encodeURIComponent(sessionId)}/expire`, null);
  } catch {
    /* already completed or expired: nothing to do */
  }
}
