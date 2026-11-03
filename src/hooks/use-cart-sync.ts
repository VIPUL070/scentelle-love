"use client";

import { useEffect, useRef } from "react";
import { toast } from "sonner";

import { getCartSnapshots } from "@/app/actions/cart";
import { useCart, useCartItems } from "@/hooks/use-cart";

/**
 * While `active` (cart drawer open / cart page mounted), refresh price and stock from the server and
 * quietly fix the cart: drop sold-out lines, lower quantities, update prices. The customer is told
 * about anything that changed. Failures are silent: the server re-checks everything at checkout anyway.
 */
export function useCartSync(active: boolean) {
  const items = useCartItems();
  const reconcile = useCart((state) => state.reconcile);

  // Re-sync when the *set of variants* changes, not on every quantity click.
  const key = items.map((item) => item.variantId).sort().join(",");
  const lastSynced = useRef<string | null>(null);

  useEffect(() => {
    if (!active || key === "" || lastSynced.current === key) return;
    lastSynced.current = key;

    let cancelled = false;
    getCartSnapshots(key.split(","))
      .then((result) => {
        if (cancelled || !result.success) {
          if (!cancelled) lastSynced.current = null;
          return;
        }
        const report = reconcile(result.data);
        for (const item of report.removed) {
          toast.warning(`${item.productTitle} was removed`, { description: "It's no longer available." });
        }
        for (const item of report.adjusted) {
          toast.info(`${item.productTitle} was updated`, { description: "Its price or availability changed." });
        }
      })
      .catch(() => {
        lastSynced.current = null;
      });

    return () => {
      cancelled = true;
      lastSynced.current = null;
    };
  }, [active, key, reconcile]);

  // Closing and reopening the drawer should check again.
  useEffect(() => {
    if (!active) lastSynced.current = null;
  }, [active]);
}
