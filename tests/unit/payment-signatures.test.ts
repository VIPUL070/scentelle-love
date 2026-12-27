import { describe, expect, it } from "vitest";

import {
  formatOrderNumber,
  hmacSha256Hex,
  safeEqualHex,
  signOrderAccess,
  verifyOrderAccess,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
  verifyStripeWebhookSignature,
} from "@/lib/payments/signature";

describe("hmacSha256Hex", () => {
  it("matches the published HMAC-SHA256 test vector", () => {
    // Wikipedia: HMAC_SHA256("key", "The quick brown fox jumps over the lazy dog")
    expect(hmacSha256Hex("key", "The quick brown fox jumps over the lazy dog")).toBe(
      "f7bc83f430538424b13298e6aa6fb143ef4d59a14946175997479dbc2d1a3cd8",
    );
  });
});

describe("safeEqualHex", () => {
  it("compares hex strings, ignoring letter case", () => {
    expect(safeEqualHex("abcdef", "ABCDEF")).toBe(true);
    expect(safeEqualHex("abcdef", "abcdee")).toBe(false);
  });

  it("returns false (and never throws) for empty, different-length or non-hex input", () => {
    expect(safeEqualHex("", "")).toBe(false);
    expect(safeEqualHex("abcd", "abcdef")).toBe(false);
    expect(safeEqualHex("zzzz", "zzzz")).toBe(false);
  });

  it("rejects odd-length strings instead of silently dropping the last character", () => {
    // Buffer.from("abc", "hex") keeps only "ab": "abc" and "abd" would otherwise compare equal.
    expect(safeEqualHex("abc", "abd")).toBe(false);
    expect(safeEqualHex("abc", "abc")).toBe(false);
  });
});

describe("Razorpay", () => {
  const secret = "key_secret";
  const orderId = "order_ABC123";
  const paymentId = "pay_XYZ789";
  const good = hmacSha256Hex(secret, `${orderId}|${paymentId}`);

  it("accepts a correct checkout signature", () => {
    expect(verifyRazorpayPaymentSignature({ orderId, paymentId, signature: good }, secret)).toBe(true);
  });

  it("rejects a tampered id, a wrong secret and a garbage signature", () => {
    expect(verifyRazorpayPaymentSignature({ orderId, paymentId: "pay_OTHER", signature: good }, secret)).toBe(false);
    expect(verifyRazorpayPaymentSignature({ orderId: "order_OTHER", paymentId, signature: good }, secret)).toBe(false);
    expect(verifyRazorpayPaymentSignature({ orderId, paymentId, signature: good }, "wrong")).toBe(false);
    expect(verifyRazorpayPaymentSignature({ orderId, paymentId, signature: "not-hex" }, secret)).toBe(false);
  });

  it("verifies the webhook over the raw body: a re-formatted body no longer matches", () => {
    const body = '{"event":"payment.captured","payload":{"amount":19900}}';
    const signature = hmacSha256Hex("whsec", body);
    expect(verifyRazorpayWebhookSignature(body, signature, "whsec")).toBe(true);
    expect(verifyRazorpayWebhookSignature(JSON.stringify(JSON.parse(body), null, 2), signature, "whsec")).toBe(false);
    expect(verifyRazorpayWebhookSignature(body, null, "whsec")).toBe(false);
    expect(verifyRazorpayWebhookSignature(body, signature, "other")).toBe(false);
  });
});

describe("Stripe webhook signature", () => {
  const secret = "whsec_test";
  const body = '{"id":"evt_1","type":"checkout.session.completed"}';
  const now = 1_800_000_000;
  const header = (timestamp: number, ...signatures: string[]) =>
    [`t=${timestamp}`, ...signatures.map((signature) => `v1=${signature}`)].join(",");
  const sign = (timestamp: number, payload = body) => hmacSha256Hex(secret, `${timestamp}.${payload}`);

  it("accepts a fresh, correctly signed request", () => {
    expect(verifyStripeWebhookSignature(body, header(now, sign(now)), secret, { nowSeconds: now })).toBe(true);
  });

  it("allows the 5-minute tolerance but not a second more (replay protection), in both directions", () => {
    expect(verifyStripeWebhookSignature(body, header(now - 300, sign(now - 300)), secret, { nowSeconds: now })).toBe(true);
    expect(verifyStripeWebhookSignature(body, header(now - 301, sign(now - 301)), secret, { nowSeconds: now })).toBe(false);
    expect(verifyStripeWebhookSignature(body, header(now + 301, sign(now + 301)), secret, { nowSeconds: now })).toBe(false);
  });

  it("accepts any one valid signature in the header (secret rotation)", () => {
    expect(verifyStripeWebhookSignature(body, header(now, "00".repeat(32), sign(now)), secret, { nowSeconds: now })).toBe(true);
  });

  it("rejects a tampered body, a wrong secret and a missing or malformed header", () => {
    expect(verifyStripeWebhookSignature(body + " ", header(now, sign(now)), secret, { nowSeconds: now })).toBe(false);
    expect(verifyStripeWebhookSignature(body, header(now, sign(now)), "other", { nowSeconds: now })).toBe(false);
    expect(verifyStripeWebhookSignature(body, null, secret, { nowSeconds: now })).toBe(false);
    expect(verifyStripeWebhookSignature(body, "", secret, { nowSeconds: now })).toBe(false);
    expect(verifyStripeWebhookSignature(body, `v1=${sign(now)}`, secret, { nowSeconds: now })).toBe(false);
    expect(verifyStripeWebhookSignature(body, `t=abc,v1=${sign(now)}`, secret, { nowSeconds: now })).toBe(false);
    expect(verifyStripeWebhookSignature(body, `t=${now}`, secret, { nowSeconds: now })).toBe(false);
  });
});

describe("private order links", () => {
  const secret = "order-secret";

  it("verifies the token it signed, for that order only", () => {
    const token = signOrderAccess("CNDL-10001", secret);
    expect(verifyOrderAccess("CNDL-10001", token, secret)).toBe(true);
    expect(verifyOrderAccess("CNDL-10002", token, secret)).toBe(false);
    expect(verifyOrderAccess("CNDL-10001", token, "other-secret")).toBe(false);
  });

  it("rejects a missing token", () => {
    expect(verifyOrderAccess("CNDL-10001", null, secret)).toBe(false);
    expect(verifyOrderAccess("CNDL-10001", undefined, secret)).toBe(false);
    expect(verifyOrderAccess("CNDL-10001", "", secret)).toBe(false);
  });

  it("is domain-separated from a bare HMAC of the order number", () => {
    expect(signOrderAccess("CNDL-10001", secret)).not.toBe(hmacSha256Hex(secret, "CNDL-10001"));
  });
});

describe("formatOrderNumber", () => {
  it("starts at 10001 and keeps counting", () => {
    expect(formatOrderNumber("CNDL", 1)).toBe("CNDL-10001");
    expect(formatOrderNumber("CNDL", 23)).toBe("CNDL-10023");
    expect(formatOrderNumber("CNDL", 99999)).toBe("CNDL-109999");
  });
});
