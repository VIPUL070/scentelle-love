"use server";

import { revalidatePath } from "next/cache";

import { ActionError, handleActionError, ok, type ActionResult } from "@/lib/action-result";
import { assertAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { sendOrderShippedEmail } from "@/lib/order-emails";
import { cancelUnpaidOrder, releaseOrderStock } from "@/lib/orders";
import { fulfilmentSchema, type FulfilmentInput } from "@/lib/validations/order-admin";

const STALE = "This order was just changed by someone else. Refresh the page and try again.";

const appendNote = (existing: string | null, line: string) => [existing, line].filter(Boolean).join("\n");

/**
 * Move an order along: ship, deliver, cancel or refund. Every change is a guarded update
 * (`where` includes the status we expect), so two admins clicking at once can't skip a step.
 */
export async function updateOrderFulfilment(input: FulfilmentInput): Promise<ActionResult> {
  try {
    const admin = await assertAdmin();
    const data = fulfilmentSchema.parse(input);

    const order = await db.order.findUnique({
      where: { id: data.orderId },
      select: { id: true, orderNumber: true, notes: true, orderStatus: true, paymentStatus: true },
    });
    if (!order) throw new ActionError("That order no longer exists.");

    const stamp = `[${new Date().toISOString().slice(0, 10)} ${admin.email}]`;

    switch (data.action) {
      case "ship": {
        const result = await db.order.updateMany({
          where: { id: order.id, orderStatus: "PROCESSING", paymentStatus: "PAID" },
          data: { orderStatus: "SHIPPED", carrierName: data.carrierName, trackingNumber: data.trackingNumber },
        });
        if (result.count === 0) throw new ActionError(STALE);
        await sendOrderShippedEmail(order.orderNumber);
        break;
      }

      case "deliver": {
        const result = await db.order.updateMany({
          where: { id: order.id, orderStatus: "SHIPPED" },
          data: { orderStatus: "DELIVERED" },
        });
        if (result.count === 0) throw new ActionError(STALE);
        break;
      }

      case "cancel": {
        const note = `${stamp} Cancelled${data.reason ? `: ${data.reason}` : "."}`;
        if (order.paymentStatus === "PAID") {
          // Paid and not yet shipped: cancel, return the stock, and leave a refund to do.
          await db.$transaction(async (tx) => {
            const result = await tx.order.updateMany({
              where: { id: order.id, orderStatus: "PROCESSING", paymentStatus: "PAID" },
              data: { orderStatus: "CANCELLED", notes: appendNote(order.notes, `${note} REFUND NEEDED.`) },
            });
            if (result.count === 0) throw new ActionError(STALE);
            await releaseOrderStock(tx, order.id);
          });
        } else {
          const cancelled = await cancelUnpaidOrder(order.id, note);
          if (!cancelled) throw new ActionError(STALE);
        }
        break;
      }

      case "refund": {
        const result = await db.order.updateMany({
          where: {
            id: order.id,
            paymentStatus: "PAID",
            orderStatus: { in: ["SHIPPED", "DELIVERED", "CANCELLED"] },
          },
          data: {
            orderStatus: "REFUNDED",
            paymentStatus: "REFUNDED",
            notes: appendNote(order.notes, `${stamp} Marked refunded${data.reference ? ` (ref ${data.reference})` : ""}.`),
          },
        });
        if (result.count === 0) throw new ActionError(STALE);
        break;
      }
    }

    revalidatePath("/admin", "layout");
    return ok();
  } catch (error) {
    return handleActionError(error, "updateOrderFulfilment");
  }
}
