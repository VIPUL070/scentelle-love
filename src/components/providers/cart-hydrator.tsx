"use client";

import { useEffect } from "react";

import { CART_STORAGE_KEY, useCart } from "@/hooks/use-cart";

/**
 * Loads the persisted cart *after* the first client render (see `skipHydration` in use-cart.ts),
 * flips `hasHydrated`, and keeps multiple browser tabs in sync via the `storage` event.
 * Renders nothing: mount it once in the root layout.
 */
export function CartHydrator() {
  useEffect(() => {
    let active = true;

    const hydrate = () => {
      // rehydrate() returns a promise or void depending on the storage; normalise both.
      Promise.resolve(useCart.persist.rehydrate())
        .catch(() => undefined) // corrupt storage: fall back to an empty cart
        .finally(() => {
          if (active) useCart.getState().setHasHydrated(true);
        });
    };

    hydrate();

    const onStorage = (event: StorageEvent) => {
      // key === null means localStorage.clear() was called in another tab
      if (event.key === CART_STORAGE_KEY || event.key === null) hydrate();
    };
    window.addEventListener("storage", onStorage);

    return () => {
      active = false;
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  return null;
}
