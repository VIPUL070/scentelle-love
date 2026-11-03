"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";

import { CartLine } from "@/components/store/cart-line";
import { ShippingMeter } from "@/components/store/shipping-meter";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useCart, useCartCoupon, useCartItems, useCartTotals } from "@/hooks/use-cart";
import { useCartSync } from "@/hooks/use-cart-sync";
import { useMediaQuery } from "@/hooks/use-media-query";
import { formatPrice } from "@/lib/utils";

/** Slide-over cart: right edge on tablet/desktop, bottom drawer on phones. Mounted once in the store layout. */
export function CartSheet() {
  const isOpen = useCart((state) => state.isOpen);
  const setOpen = useCart((state) => state.setOpen);
  const closeCart = useCart((state) => state.closeCart);
  const hasHydrated = useCart((state) => state.hasHydrated);

  const items = useCartItems();
  const coupon = useCartCoupon();
  const totals = useCartTotals();
  const isWide = useMediaQuery("(min-width: 640px)");

  useCartSync(isOpen);

  const count = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <Sheet open={isOpen} onOpenChange={setOpen}>
      <SheetContent
        side={isWide ? "right" : "bottom"}
        aria-describedby="cart-sheet-description"
        className={isWide ? undefined : "h-[88dvh] max-h-[88dvh]"}
      >
        <SheetHeader className="border-b border-candle-border">
          <SheetTitle>Your cart{count > 0 ? ` (${count})` : ""}</SheetTitle>
          <SheetDescription id="cart-sheet-description">Review your items before checkout.</SheetDescription>
        </SheetHeader>

        {!hasHydrated || items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <ShoppingBag className="size-10 text-candle-accent" strokeWidth={1} aria-hidden="true" />
            <p className="mt-4 font-display text-2xl">Your cart is empty</p>
            <p className="mt-2 text-candle-muted">Find a scent you like and it will wait for you here.</p>
            <Button asChild className="mt-6" onClick={closeCart}>
              <Link href="/shop">Browse candles</Link>
            </Button>
          </div>
        ) : (
          <>
            <div className="border-b border-candle-border px-6 py-4">
              <ShippingMeter totals={totals} />
            </div>

            <ul className="flex-1 divide-y divide-candle-border overflow-y-auto px-6">
              {items.map((item) => (
                <CartLine key={item.variantId} item={item} onNavigate={closeCart} />
              ))}
            </ul>

            <SheetFooter>
              <dl className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <dt className="text-candle-muted">Subtotal</dt>
                  <dd>{formatPrice(totals.subtotalInCents, { compact: true })}</dd>
                </div>
                {totals.discountInCents > 0 && coupon && (
                  <div className="flex justify-between">
                    <dt className="text-candle-muted">Code {coupon.code}</dt>
                    <dd>−{formatPrice(totals.discountInCents, { compact: true })}</dd>
                  </div>
                )}
              </dl>
              <p className="text-xs text-candle-muted">Shipping and any discount code are finalised at checkout.</p>
              <Button asChild size="lg" fullWidth onClick={closeCart}>
                <Link href="/checkout">Checkout</Link>
              </Button>
              <Button asChild variant="outline" fullWidth onClick={closeCart}>
                <Link href="/cart">View cart</Link>
              </Button>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
