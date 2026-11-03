"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

import { useCart } from "@/hooks/use-cart";

/** Empties the cart once the customer has reached their order page. */
export function ClearCartOnMount() {
  const clear = useCart((state) => state.clear);
  const hasHydrated = useCart((state) => state.hasHydrated);

  useEffect(() => {
    // Wait for the persisted cart to load first, otherwise the rehydrate would bring the old items back.
    if (hasHydrated) clear();
  }, [hasHydrated, clear]);

  return null;
}

/** Re-fetches the page every few seconds while the payment is still being confirmed (webhooks can lag). */
export function AutoRefresh({ intervalMs = 4000, maxAttempts = 15 }: { intervalMs?: number; maxAttempts?: number }) {
  const router = useRouter();
  const attempts = useRef(0);

  useEffect(() => {
    const timer = setInterval(() => {
      attempts.current += 1;
      if (attempts.current > maxAttempts) {
        clearInterval(timer);
        return;
      }
      router.refresh();
    }, intervalMs);
    return () => clearInterval(timer);
  }, [router, intervalMs, maxAttempts]);

  return null;
}
