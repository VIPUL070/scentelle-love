"use client";

import { motion, useReducedMotion } from "framer-motion";

import type { OrderTotals } from "@/lib/pricing";
import { formatPrice } from "@/lib/utils";

interface ShippingMeterProps {
  totals: Pick<OrderTotals, "qualifiesForFreeShipping" | "freeShippingRemainingInCents" | "freeShippingProgress">;
}

export function ShippingMeter({ totals }: ShippingMeterProps) {
  const reduceMotion = useReducedMotion();

  return (
    <div>
      <p className="text-sm" aria-live="polite">
        {totals.qualifiesForFreeShipping
          ? "Your order ships free."
          : `Add ${formatPrice(totals.freeShippingRemainingInCents, { compact: true })} more for free shipping.`}
      </p>
      <div
        role="progressbar"
        aria-label="Progress towards free shipping"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={totals.freeShippingProgress}
        className="mt-2 h-1 overflow-hidden bg-candle-surface-hover"
      >
        <motion.div
          className="h-full bg-candle-accent"
          initial={false}
          animate={{ width: `${totals.freeShippingProgress}%` }}
          transition={reduceMotion ? { duration: 0 } : { duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
    </div>
  );
}
