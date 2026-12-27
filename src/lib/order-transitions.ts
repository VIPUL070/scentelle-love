import type { OrderStatus, PaymentStatus } from "@prisma/client";

/**
 * What an admin may do to an order, given where it is. One pure function so the buttons shown on the
 * order page and the checks in the Server Action can never disagree.
 */
export type FulfilmentAction = "ship" | "deliver" | "cancel" | "refund";

export interface OrderState {
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
}

export function availableActions({ orderStatus, paymentStatus }: OrderState): FulfilmentAction[] {
  const paid = paymentStatus === "PAID";
  // A refunded payment is final: nothing further can be done to the order, whatever its status says.
  if (paymentStatus === "REFUNDED") return [];

  switch (orderStatus) {
    case "PENDING":
      return paid ? [] : ["cancel"];
    case "PROCESSING":
      return paid ? ["ship", "cancel"] : [];
    case "SHIPPED":
      return paid ? ["deliver", "refund"] : [];
    case "DELIVERED":
      return paid ? ["refund"] : [];
    case "CANCELLED":
      // Paid then cancelled = the customer is owed money.
      return paid ? ["refund"] : [];
    default:
      return [];
  }
}

export const ACTION_LABELS: Record<FulfilmentAction, string> = {
  ship: "Mark as shipped",
  deliver: "Mark as delivered",
  cancel: "Cancel order",
  refund: "Mark as refunded",
};

/** Orders that were paid but cancelled: they need a refund issued in the payment gateway. */
export function needsRefund(state: OrderState): boolean {
  return state.paymentStatus === "PAID" && state.orderStatus === "CANCELLED";
}
