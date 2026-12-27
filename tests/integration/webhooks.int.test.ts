import type { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { connectTestDb, makeCoupon, makeOrder, makeVariant, TEST_DATABASE_URL, wipe } from "./helpers";

describe.skipIf(!TEST_DATABASE_URL)("webhook idempotency against a real database", () => {
  let db: PrismaClient;
  let processWebhookOnce: typeof import("@/lib/webhook-events").processWebhookOnce;
  let markOrderPaid: typeof import("@/lib/orders").markOrderPaid;

  beforeAll(async () => {
    db = await connectTestDb();
    ({ processWebhookOnce } = await import("@/lib/webhook-events"));
    ({ markOrderPaid } = await import("@/lib/orders"));
  });
  beforeEach(async () => {
    await wipe(db);
  });
  afterAll(async () => {
    await db?.$disconnect();
  });

  const event = (id: string) => ({ id, type: "payment.captured", payload: { hello: "world" } });

  it("runs the handler the first time and records the event as processed", async () => {
    let runs = 0;
    const result = await processWebhookOnce(event("evt_1"), async () => {
      runs += 1;
    });
    expect(result).toBe("processed");
    expect(runs).toBe(1);
    expect((await db.webhookEvent.findUniqueOrThrow({ where: { id: "evt_1" } })).processed).toBe(true);
  });

  it("acknowledges a repeat delivery without running the handler again", async () => {
    let runs = 0;
    const handler = async () => {
      runs += 1;
    };
    await processWebhookOnce(event("evt_2"), handler);
    expect(await processWebhookOnce(event("evt_2"), handler)).toBe("duplicate");
    expect(runs).toBe(1);
  });

  it("leaves a failed event unprocessed, passes the error on, and runs it again on the gateway's retry", async () => {
    await expect(
      processWebhookOnce(event("evt_3"), async () => {
        throw new Error("database blip");
      }),
    ).rejects.toThrow("database blip");
    expect((await db.webhookEvent.findUniqueOrThrow({ where: { id: "evt_3" } })).processed).toBe(false);

    let runs = 0;
    expect(
      await processWebhookOnce(event("evt_3"), async () => {
        runs += 1;
      }),
    ).toBe("processed");
    expect(runs).toBe(1);
    expect((await db.webhookEvent.findUniqueOrThrow({ where: { id: "evt_3" } })).processed).toBe(true);
  });

  it("treats different event ids independently", async () => {
    let runs = 0;
    const handler = async () => {
      runs += 1;
    };
    await processWebhookOnce(event("evt_a"), handler);
    await processWebhookOnce(event("evt_b"), handler);
    expect(runs).toBe(2);
  });

  it("charges an order once even if the gateway delivers the same event many times at once", async () => {
    const variant = await makeVariant(db, 5);
    const coupon = await makeCoupon(db);
    const order = await makeOrder(db, { lines: [{ variantId: variant.id, quantity: 1 }], couponId: coupon.id });

    await Promise.all(
      Array.from({ length: 5 }, () =>
        processWebhookOnce(event("evt_same"), async () => {
          await markOrderPaid({ match: { orderNumber: order.orderNumber }, transactionId: "pay_1" });
        }),
      ),
    );

    expect((await db.order.findUniqueOrThrow({ where: { id: order.id } })).paymentStatus).toBe("PAID");
    expect((await db.coupon.findUniqueOrThrow({ where: { id: coupon.id } })).usedCount).toBe(1);
  });
});
