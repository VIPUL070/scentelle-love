import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Pure HMAC helpers for payment confirmation and private order links. No I/O and no framework
 * imports, so every function here can be unit-tested directly.
 */

export function hmacSha256Hex(secret: string, payload: string): string {
  return createHmac("sha256", secret).update(payload, "utf8").digest("hex");
}

/** Constant-time comparison of two hex strings; false (never a throw) for any malformed input. */
export function safeEqualHex(a: string, b: string): boolean {
  if (a.length === 0 || a.length % 2 !== 0 || a.length !== b.length || !/^[0-9a-f]+$/i.test(a) || !/^[0-9a-f]+$/i.test(b)) return false;
  return timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
}

/** Razorpay Checkout success callback: HMAC-SHA256(`${order_id}|${payment_id}`, key_secret). */
export function verifyRazorpayPaymentSignature(
  params: { orderId: string; paymentId: string; signature: string },
  keySecret: string,
): boolean {
  return safeEqualHex(hmacSha256Hex(keySecret, `${params.orderId}|${params.paymentId}`), params.signature);
}

/** Razorpay webhook: HMAC-SHA256 of the *raw* request body with the webhook secret. */
export function verifyRazorpayWebhookSignature(rawBody: string, signature: string | null, webhookSecret: string): boolean {
  if (!signature) return false;
  return safeEqualHex(hmacSha256Hex(webhookSecret, rawBody), signature);
}

/**
 * Stripe webhook: header `t=<unix>,v1=<hex>[,v1=<hex>]`, signed payload `${t}.${rawBody}`.
 * Rejects timestamps outside `toleranceSeconds` so a captured request can't be replayed later.
 */
export function verifyStripeWebhookSignature(
  rawBody: string,
  header: string | null,
  webhookSecret: string,
  options: { toleranceSeconds?: number; nowSeconds?: number } = {},
): boolean {
  if (!header) return false;
  const { toleranceSeconds = 300, nowSeconds = Math.floor(Date.now() / 1000) } = options;

  let timestamp: number | null = null;
  const signatures: string[] = [];
  for (const part of header.split(",")) {
    const [key, value] = part.split("=", 2);
    if (key === "t" && value) timestamp = Number(value);
    if (key === "v1" && value) signatures.push(value);
  }
  if (timestamp === null || !Number.isFinite(timestamp) || signatures.length === 0) return false;
  if (Math.abs(nowSeconds - timestamp) > toleranceSeconds) return false;

  const expected = hmacSha256Hex(webhookSecret, `${timestamp}.${rawBody}`);
  return signatures.some((signature) => safeEqualHex(expected, signature));
}

/**
 * Private link token for an order (success page, guest order emails): HMAC of the order number.
 * Order numbers are sequential and guessable; this token is what makes a link private.
 */
export function signOrderAccess(orderNumber: string, secret: string): string {
  return hmacSha256Hex(secret, `order-access:${orderNumber}`);
}

export function verifyOrderAccess(orderNumber: string, token: string | null | undefined, secret: string): boolean {
  return !!token && safeEqualHex(signOrderAccess(orderNumber, secret), token);
}

/** `CNDL-10023` from counter value 23 (numbering starts at 10001). */
export function formatOrderNumber(prefix: string, counter: number): string {
  return `${prefix}-${10000 + counter}`;
}
