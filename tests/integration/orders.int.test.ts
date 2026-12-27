import type { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { connectTestDb, makeCoupon, makeOrder, makeVariant, stockOf, TEST_DATABASE_URL, wipe } from "./helpers";

type Orders = typeof import("@/lib/orders");

describe.skipIf(!TEST_DATABASE_URL)("orders against a real database", () => {
  let db: PrismaClient;
  let orders: Orders;

  beforeAll(async () => {
    db = await connectTestDb();
    orders = await import("@/lib/orders");
  });
  beforeEach(async () => {
    await wipe(db);
  });
  afterAll(async () => {
    await db?.$disconnect();
  });

  const orderRow = (id: string) => db.order.findUniqueOrThrow({ where: { id } });

  describe("nextOrderNumber", () => {
    it("hands out sequential numbers starting at 10001", async () => {
      const first = await db.$transaction((tx) => orders.nextOrderNumber(tx));
      const second = await db.$transaction((tx) => orders.nextOrderNumber(tx));
      expect(first).toMatch(/-10001$/);
      expect(second).toMatch(/-10002$/);
    });

    it("never repeats a number when many checkouts happen at the same moment", async () => {
      const numbers = await Promise.all(Array.from({ length: 20 }, () => db.$transaction((tx) => orders.nextOrderNumber(tx))));
      expect(new Set(numbers).size).toBe(20);
    });
  });

  describe("markOrderPaid", () => {
    it("marks a pending order paid and starts processing it", async () => {
      const variant = await makeVariant(db, 5);
      const order = await makeOrder(db, { lines: [{ variantId: variant.id, quantity: 2 }] });

      const outcome = await orders.markOrderPaid({ match: { orderNumber: order.orderNumber }, transactionId: "pay_1" });

      expect(outcome).toEqual({ status: "paid", orderNumber: order.orderNumber });
      const saved = await orderRow(order.id);
      expect(saved.paymentStatus).toBe("PAID");
      expect(saved.orderStatus).toBe("PROCESSING");
      expect(saved.transactionId).toBe("pay_1");
      expect(await stockOf(db, variant.id)).toBe(5); // already reserved at checkout, so unchanged
    });

    it("finds the order by the gateway order id as well", async () => {
      const variant = await makeVariant(db, 5);
      const order = await makeOrder(db, { lines: [{ variantId: variant.id, quantity: 1 }], paymentId: "order_abc" });
      const outcome = await orders.markOrderPaid({ match: { gatewayOrderId: "order_abc" }, transactionId: "pay_2" });
      expect(outcome.status).toBe("paid");
      expect((await orderRow(order.id)).paymentStatus).toBe("PAID");
    });

    it("says not_found for an unknown order", async () => {
      expect(await orders.markOrderPaid({ match: { orderNumber: "NOPE-1" }, transactionId: null })).toEqual({ status: "not_found" });
    });

    it("is idempotent: calling it again changes nothing and counts the coupon once", async () => {
      const variant = await makeVariant(db, 5);
      const coupon = await makeCoupon(db);
      const order = await makeOrder(db, { lines: [{ variantId: variant.id, quantity: 1 }], couponId: coupon.id });

      const first = await orders.markOrderPaid({ match: { orderNumber: order.orderNumber }, transactionId: "pay_1" });
      const second = await orders.markOrderPaid({ match: { orderNumber: order.orderNumber }, transactionId: "pay_1" });

      expect(first.status).toBe("paid");
      expect(second.status).toBe("already_paid");
      expect((await db.coupon.findUniqueOrThrow({ where: { id: coupon.id } })).usedCount).toBe(1);
    });

    it("lets exactly one of several simultaneous confirmations win (browser callback + webhooks)", async () => {
      const variant = await makeVariant(db, 5);
      const coupon = await makeCoupon(db);
      const order = await makeOrder(db, { lines: [{ variantId: variant.id, quantity: 1 }], couponId: coupon.id });

      const outcomes = await Promise.all(
        Array.from({ length: 6 }, () => orders.markOrderPaid({ match: { orderNumber: order.orderNumber }, transactionId: "pay_1" })),
      );

      expect(outcomes.filter((outcome) => outcome.status === "paid")).toHaveLength(1);
      expect(outcomes.filter((outcome) => outcome.status === "already_paid")).toHaveLength(5);
      expect((await db.coupon.findUniqueOrThrow({ where: { id: coupon.id } })).usedCount).toBe(1);
    });

    it("refuses to mark an order paid when the gateway charged a different amount", async () => {
      const variant = await makeVariant(db, 5);
      const order = await makeOrder(db, { lines: [{ variantId: variant.id, quantity: 1 }], totalInCents: 50_000 });

      const outcome = await orders.markOrderPaid({
        match: { orderNumber: order.orderNumber },
        transactionId: "pay_1",
        charged: { amountInCents: 100, currency: "INR" },
      });

      expect(outcome.status).toBe("amount_mismatch");
      const saved = await orderRow(order.id);
      expect(saved.paymentStatus).toBe("UNPAID");
      expect(saved.notes).toContain("Not marked paid");
    });

    it("refuses a payment in the wrong currency, and accepts the right amount in any letter case", async () => {
      const variant = await makeVariant(db, 5);
      const wrong = await makeOrder(db, { lines: [{ variantId: variant.id, quantity: 1 }] });
      const right = await makeOrder(db, { lines: [{ variantId: variant.id, quantity: 1 }] });

      expect((await orders.markOrderPaid({ match: { orderNumber: wrong.orderNumber }, transactionId: "p", charged: { amountInCents: 50_000, currency: "USD" } })).status).toBe("amount_mismatch");
      expect((await orders.markOrderPaid({ match: { orderNumber: right.orderNumber }, transactionId: "p", charged: { amountInCents: 50_000, currency: "inr" } })).status).toBe("paid");
    });

    describe("when the payment arrives after the stock hold expired", () => {
      it("takes the stock back and carries on if it is still available", async () => {
        const variant = await makeVariant(db, 5);
        const order = await makeOrder(db, { lines: [{ variantId: variant.id, quantity: 2 }], stockReleasedAt: new Date(), reservationExpiresAt: new Date(Date.now() - 60_000) });

        const outcome = await orders.markOrderPaid({ match: { orderNumber: order.orderNumber }, transactionId: "pay_late" });

        expect(outcome.status).toBe("paid");
        expect(await stockOf(db, variant.id)).toBe(3);
        const saved = await orderRow(order.id);
        expect(saved.orderStatus).toBe("PROCESSING");
        expect(saved.stockReleasedAt).toBeNull();
      });

      it("flags a refund and leaves stock untouched if the items sold out meanwhile", async () => {
        const plenty = await makeVariant(db, 10);
        const scarce = await makeVariant(db, 1);
        const coupon = await makeCoupon(db);
        const order = await makeOrder(db, {
          lines: [
            { variantId: plenty.id, quantity: 2 },
            { variantId: scarce.id, quantity: 3 },
          ],
          couponId: coupon.id,
          stockReleasedAt: new Date(),
        });

        const outcome = await orders.markOrderPaid({ match: { orderNumber: order.orderNumber }, transactionId: "pay_late" });

        expect(outcome.status).toBe("paid_needs_refund");
        const saved = await orderRow(order.id);
        expect(saved.orderStatus).toBe("CANCELLED");
        expect(saved.paymentStatus).toBe("PAID");
        expect(saved.notes).toContain("REFUND NEEDED");
        expect(await stockOf(db, plenty.id)).toBe(10); // the part that was taken is put back
        expect(await stockOf(db, scarce.id)).toBe(1);
        expect((await db.coupon.findUniqueOrThrow({ where: { id: coupon.id } })).usedCount).toBe(0);
      });
    });
  });

  describe("releaseOrderStock", () => {
    it("returns the reserved units once, however often it is called", async () => {
      const variant = await makeVariant(db, 5);
      const order = await makeOrder(db, { lines: [{ variantId: variant.id, quantity: 2 }] });

      expect(await db.$transaction((tx) => orders.releaseOrderStock(tx, order.id))).toBe(true);
      expect(await db.$transaction((tx) => orders.releaseOrderStock(tx, order.id))).toBe(false);
      expect(await stockOf(db, variant.id)).toBe(7);
    });

    it("cannot double-release when two cancellations race", async () => {
      const variant = await makeVariant(db, 5);
      const order = await makeOrder(db, { lines: [{ variantId: variant.id, quantity: 2 }] });

      const results = await Promise.all([
        db.$transaction((tx) => orders.releaseOrderStock(tx, order.id)),
        db.$transaction((tx) => orders.releaseOrderStock(tx, order.id)),
      ]);

      expect(results.filter(Boolean)).toHaveLength(1);
      expect(await stockOf(db, variant.id)).toBe(7);
    });
  });

  describe("cancelUnpaidOrder", () => {
    it("cancels an unpaid order, records why, and returns its stock", async () => {
      const variant = await makeVariant(db, 5);
      const order = await makeOrder(db, { lines: [{ variantId: variant.id, quantity: 2 }] });

      expect(await orders.cancelUnpaidOrder(order.id, "Customer changed their mind")).toBe(true);

      const saved = await orderRow(order.id);
      expect(saved.orderStatus).toBe("CANCELLED");
      expect(saved.notes).toContain("Customer changed their mind");
      expect(await stockOf(db, variant.id)).toBe(7);
    });

    it("also cancels an order whose payment attempt failed", async () => {
      const variant = await makeVariant(db, 5);
      const order = await makeOrder(db, { lines: [{ variantId: variant.id, quantity: 1 }], paymentStatus: "FAILED" });
      expect(await orders.cancelUnpaidOrder(order.id, "expired")).toBe(true);
    });

    it("never touches a paid order", async () => {
      const variant = await makeVariant(db, 5);
      const order = await makeOrder(db, { lines: [{ variantId: variant.id, quantity: 1 }], paymentStatus: "PAID", orderStatus: "PROCESSING" });

      expect(await orders.cancelUnpaidOrder(order.id, "expired")).toBe(false);
      expect((await orderRow(order.id)).orderStatus).toBe("PROCESSING");
      expect(await stockOf(db, variant.id)).toBe(5);
    });

    it("returns false for an order that does not exist", async () => {
      expect(await orders.cancelUnpaidOrder("missing-id", "x")).toBe(false);
    });
  });

  describe("releaseExpiredReservations", () => {
    it("cancels only unpaid orders whose hold has run out", async () => {
      const variant = await makeVariant(db, 10);
      const past = new Date(Date.now() - 60_000);
      const future = new Date(Date.now() + 600_000);
      const expired = await makeOrder(db, { lines: [{ variantId: variant.id, quantity: 2 }], reservationExpiresAt: past });
      const stillHeld = await makeOrder(db, { lines: [{ variantId: variant.id, quantity: 1 }], reservationExpiresAt: future });
      const paid = await makeOrder(db, { lines: [{ variantId: variant.id, quantity: 1 }], reservationExpiresAt: past, paymentStatus: "PAID", orderStatus: "PROCESSING" });

      expect(await orders.releaseExpiredReservations()).toBe(1);

      expect((await orderRow(expired.id)).orderStatus).toBe("CANCELLED");
      expect((await orderRow(stillHeld.id)).orderStatus).toBe("PENDING");
      expect((await orderRow(paid.id)).orderStatus).toBe("PROCESSING");
      expect(await stockOf(db, variant.id)).toBe(12);
    });

    it("does nothing the second time", async () => {
      const variant = await makeVariant(db, 10);
      await makeOrder(db, { lines: [{ variantId: variant.id, quantity: 2 }], reservationExpiresAt: new Date(Date.now() - 60_000) });
      expect(await orders.releaseExpiredReservations()).toBe(1);
      expect(await orders.releaseExpiredReservations()).toBe(0);
      expect(await stockOf(db, variant.id)).toBe(12);
    });
  });

  describe("markPaymentFailed", () => {
    it("moves an unpaid order to FAILED but keeps the stock held so the customer can retry", async () => {
      const variant = await makeVariant(db, 5);
      const order = await makeOrder(db, { lines: [{ variantId: variant.id, quantity: 1 }], paymentId: "order_fail" });

      await orders.markPaymentFailed("order_fail");

      const saved = await orderRow(order.id);
      expect(saved.paymentStatus).toBe("FAILED");
      expect(saved.orderStatus).toBe("PENDING");
      expect(saved.stockReleasedAt).toBeNull();
    });

    it("lets a retry succeed after a failure", async () => {
      const variant = await makeVariant(db, 5);
      const order = await makeOrder(db, { lines: [{ variantId: variant.id, quantity: 1 }], paymentId: "order_retry" });
      await orders.markPaymentFailed("order_retry");
      expect((await orders.markOrderPaid({ match: { gatewayOrderId: "order_retry" }, transactionId: "pay_ok" })).status).toBe("paid");
      expect((await orderRow(order.id)).paymentStatus).toBe("PAID");
    });

    it("does not downgrade a paid order", async () => {
      const variant = await makeVariant(db, 5);
      const order = await makeOrder(db, { lines: [{ variantId: variant.id, quantity: 1 }], paymentId: "order_paid", paymentStatus: "PAID", orderStatus: "PROCESSING" });
      await orders.markPaymentFailed("order_paid");
      expect((await orderRow(order.id)).paymentStatus).toBe("PAID");
    });
  });
});
