import { describe, expect, it } from "vitest";

import { ACTION_LABELS, availableActions, needsRefund, type FulfilmentAction } from "@/lib/order-transitions";

type Order = Parameters<typeof availableActions>[0];
const ORDER_STATUSES: Order["orderStatus"][] = ["PENDING", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"];
const PAYMENT_STATUSES: Order["paymentStatus"][] = ["UNPAID", "PAID", "FAILED", "REFUNDED"];

const actions = (orderStatus: Order["orderStatus"], paymentStatus: Order["paymentStatus"]) =>
  availableActions({ orderStatus, paymentStatus });

describe("availableActions", () => {
  it("lets an unpaid pending order only be cancelled", () => {
    expect(actions("PENDING", "UNPAID")).toEqual(["cancel"]);
    expect(actions("PENDING", "FAILED")).toEqual(["cancel"]);
  });

  it("lets a paid, processing order be shipped or cancelled", () => {
    expect(actions("PROCESSING", "PAID")).toEqual(["ship", "cancel"]);
  });

  it("walks a paid order forward: shipped -> delivered -> refund", () => {
    expect(actions("SHIPPED", "PAID")).toEqual(["deliver", "refund"]);
    expect(actions("DELIVERED", "PAID")).toEqual(["refund"]);
  });

  it("offers a refund on a paid-then-cancelled order (the customer is owed money)", () => {
    expect(actions("CANCELLED", "PAID")).toEqual(["refund"]);
    expect(actions("CANCELLED", "UNPAID")).toEqual([]);
  });

  it("offers nothing once an order is refunded", () => {
    for (const paymentStatus of PAYMENT_STATUSES) expect(actions("REFUNDED", paymentStatus)).toEqual([]);
    for (const orderStatus of ORDER_STATUSES) expect(actions(orderStatus, "REFUNDED")).toEqual([]);
  });

  it("never offers shipping or delivery for an order that has not been paid", () => {
    for (const orderStatus of ORDER_STATUSES) {
      for (const paymentStatus of PAYMENT_STATUSES.filter((status) => status !== "PAID")) {
        const offered = actions(orderStatus, paymentStatus);
        expect(offered).not.toContain("ship");
        expect(offered).not.toContain("deliver");
        expect(offered).not.toContain("refund");
      }
    }
  });

  it("has a label for every action it can return", () => {
    const seen = new Set<FulfilmentAction>();
    for (const orderStatus of ORDER_STATUSES) {
      for (const paymentStatus of PAYMENT_STATUSES) actions(orderStatus, paymentStatus).forEach((action) => seen.add(action));
    }
    for (const action of seen) expect(ACTION_LABELS[action]).toBeTruthy();
    expect([...seen].sort()).toEqual(["cancel", "deliver", "refund", "ship"]);
  });
});

describe("needsRefund", () => {
  it("is true only for a paid order that was cancelled", () => {
    expect(needsRefund({ orderStatus: "CANCELLED", paymentStatus: "PAID" })).toBe(true);
    expect(needsRefund({ orderStatus: "CANCELLED", paymentStatus: "UNPAID" })).toBe(false);
    expect(needsRefund({ orderStatus: "PROCESSING", paymentStatus: "PAID" })).toBe(false);
    expect(needsRefund({ orderStatus: "REFUNDED", paymentStatus: "REFUNDED" })).toBe(false);
  });
});
