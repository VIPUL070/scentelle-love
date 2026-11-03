"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { updateOrderFulfilment } from "@/app/actions/admin-orders";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ACTION_LABELS, availableActions, type OrderState } from "@/lib/order-transitions";

interface OrderActionsProps extends OrderState {
  orderId: string;
  carrierName: string | null;
  trackingNumber: string | null;
}

export function OrderActions({ orderId, orderStatus, paymentStatus, carrierName, trackingNumber }: OrderActionsProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [carrier, setCarrier] = useState(carrierName ?? "");
  const [tracking, setTracking] = useState(trackingNumber ?? "");
  const [reason, setReason] = useState("");
  const actions = availableActions({ orderStatus, paymentStatus });

  if (actions.length === 0) {
    return <p className="text-sm text-candle-muted">Nothing more to do for this order.</p>;
  }

  function run(input: Parameters<typeof updateOrderFulfilment>[0], success: string) {
    startTransition(async () => {
      const result = await updateOrderFulfilment(input);
      if (result.success) {
        toast.success(success);
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <div className="space-y-6">
      {actions.includes("ship") && (
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            run({ action: "ship", orderId, carrierName: carrier, trackingNumber: tracking }, "Marked as shipped");
          }}
        >
          <h3 className="font-display text-xl">Ship</h3>
          <div>
            <label htmlFor="carrier" className="mb-1.5 block text-sm">
              Courier
            </label>
            <Input id="carrier" value={carrier} onChange={(e) => setCarrier(e.target.value)} placeholder="e.g. Delhivery" required />
          </div>
          <div>
            <label htmlFor="tracking" className="mb-1.5 block text-sm">
              Tracking number
            </label>
            <Input id="tracking" value={tracking} onChange={(e) => setTracking(e.target.value)} required />
          </div>
          <Button type="submit" loading={isPending} fullWidth>
            {ACTION_LABELS.ship}
          </Button>
        </form>
      )}

      {actions.includes("deliver") && (
        <Button loading={isPending} fullWidth onClick={() => run({ action: "deliver", orderId }, "Marked as delivered")}>
          {ACTION_LABELS.deliver}
        </Button>
      )}

      {actions.includes("refund") && (
        <div className="space-y-3">
          <p className="text-sm text-candle-muted">
            Issue the refund in your payment gateway's dashboard first, then record it here.
          </p>
          <Button
            variant="outline"
            loading={isPending}
            fullWidth
            onClick={() => {
              if (window.confirm("Mark this order as refunded? Only do this after the refund has been issued in the gateway.")) {
                run({ action: "refund", orderId }, "Marked as refunded");
              }
            }}
          >
            {ACTION_LABELS.refund}
          </Button>
        </div>
      )}

      {actions.includes("cancel") && (
        <div className="space-y-3 border-t border-candle-border pt-6">
          <label htmlFor="cancel-reason" className="block text-sm">
            Reason (optional)
          </label>
          <Input id="cancel-reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} />
          <Button
            variant="outline"
            loading={isPending}
            fullWidth
            onClick={() => {
              const message =
                paymentStatus === "PAID"
                  ? "Cancel this paid order? The stock is returned and you'll need to refund the customer."
                  : "Cancel this order and return its stock?";
              if (window.confirm(message)) run({ action: "cancel", orderId, reason: reason || undefined }, "Order cancelled");
            }}
          >
            {ACTION_LABELS.cancel}
          </Button>
        </div>
      )}
    </div>
  );
}
