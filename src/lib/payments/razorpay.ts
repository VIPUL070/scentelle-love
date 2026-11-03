import "server-only";

import { optionalEnv, requireEnv } from "@/lib/env";
import { siteConfig } from "@/lib/config";

export function isRazorpayConfigured(): boolean {
  return !!optionalEnv("RAZORPAY_KEY_ID") && !!optionalEnv("RAZORPAY_KEY_SECRET");
}

export interface RazorpayOrder {
  id: string;
  amount: number;
  currency: string;
}

/** Create a Razorpay order for `amountInCents` (paise). Plain REST call: no SDK needed. */
export async function createRazorpayOrder(params: { amountInCents: number; receipt: string }): Promise<RazorpayOrder> {
  const keyId = requireEnv("RAZORPAY_KEY_ID");
  const keySecret = requireEnv("RAZORPAY_KEY_SECRET");

  const response = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`,
    },
    body: JSON.stringify({
      amount: params.amountInCents,
      currency: siteConfig.currency,
      receipt: params.receipt,
      notes: { order_number: params.receipt },
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    console.error("[razorpay] create order failed", response.status, await response.text().catch(() => ""));
    throw new Error("Razorpay order creation failed.");
  }

  const body = (await response.json()) as Partial<RazorpayOrder>;
  if (typeof body.id !== "string" || typeof body.amount !== "number" || typeof body.currency !== "string") {
    throw new Error("Razorpay returned an unexpected response.");
  }
  return { id: body.id, amount: body.amount, currency: body.currency };
}
