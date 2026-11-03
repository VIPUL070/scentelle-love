import { z } from "zod";

const orderId = z.string().min(1);

/** Admin fulfilment payload: one shape per action, so "ship" can't be sent without a tracking number. */
export const fulfilmentSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("ship"),
    orderId,
    carrierName: z.string().trim().min(2, "Enter the courier name.").max(60),
    trackingNumber: z.string().trim().min(3, "Enter the tracking number.").max(60),
  }),
  z.object({ action: z.literal("deliver"), orderId }),
  z.object({ action: z.literal("cancel"), orderId, reason: z.string().trim().max(300).optional() }),
  z.object({ action: z.literal("refund"), orderId, reference: z.string().trim().max(100).optional() }),
]);

export type FulfilmentInput = z.infer<typeof fulfilmentSchema>;
