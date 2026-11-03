"use client";

import { useCallback } from "react";
import { toast } from "sonner";

import { useCart, type AddToCartResult, type CartItemInput } from "@/hooks/use-cart";
import { siteConfig } from "@/lib/config";

/**
 * Adds a variant to the cart and tells the customer what happened, whatever the outcome:
 * added, added fewer than asked (stock), already at the limit, or sold out.
 * Shared by product tiles and the product page.
 */
export function useAddToCart() {
  const addItem = useCart((state) => state.addItem);
  const openCart = useCart((state) => state.openCart);

  return useCallback(
    (input: CartItemInput, quantity = 1, options: { openDrawer?: boolean } = {}): AddToCartResult => {
      const { openDrawer = true } = options;
      const result = addItem(input, quantity);

      if (result.ok) {
        toast.success(`${input.productTitle} added to your cart`, {
          description: result.clamped
            ? `Only ${Math.min(input.inventoryCount, siteConfig.maxQuantityPerLine)} available, so that's the most you can add.`
            : input.variantTitle,
        });
        if (openDrawer) openCart();
      } else if (result.reason === "out_of_stock") {
        toast.error(`${input.productTitle} is sold out`, {
          description: "Check back soon.",
        });
      } else {
        toast.info("Your cart already has the most we can offer", {
          description: `${input.productTitle} (${input.variantTitle})`,
        });
      }

      return result;
    },
    [addItem, openCart],
  );
}
