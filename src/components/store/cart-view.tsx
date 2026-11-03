"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";

import { CartLine } from "@/components/store/cart-line";
import { CouponBox } from "@/components/store/coupon-box";
import { ShippingMeter } from "@/components/store/shipping-meter";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCart, useCartCoupon, useCartItems, useCartTotals } from "@/hooks/use-cart";
import { useCartSync } from "@/hooks/use-cart-sync";
import { formatPrice } from "@/lib/utils";

export function CartView() {
  const hasHydrated = useCart((state) => state.hasHydrated);
  const items = useCartItems();
  const coupon = useCartCoupon();
  const totals = useCartTotals();

  useCartSync(true);

  if (!hasHydrated) {
    return (
      <div className="mt-10 grid gap-12 lg:grid-cols-[minmax(0,1fr)_24rem]" aria-busy="true">
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mt-10 flex flex-col items-center border border-candle-border bg-candle-surface px-6 py-20 text-center">
        <ShoppingBag className="size-10 text-candle-accent" strokeWidth={1} aria-hidden="true" />
        <p className="mt-4 font-display text-3xl">Your cart is empty</p>
        <p className="mt-2 text-candle-muted">Find a scent you like and it will wait for you here.</p>
        <Button asChild className="mt-8">
          <Link href="/shop">Browse candles</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mt-10 grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_24rem]">
      <ul className="divide-y divide-candle-border border-y border-candle-border">
        {items.map((item) => (
          <CartLine key={item.variantId} item={item} />
        ))}
      </ul>

      <aside aria-label="Order summary" className="space-y-6 border border-candle-border bg-candle-surface p-6 lg:sticky lg:top-28">
        <ShippingMeter totals={totals} />
        <CouponBox subtotalInCents={totals.subtotalInCents} />

        <dl className="space-y-2 border-t border-candle-border pt-5 text-sm">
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
          <div className="flex justify-between">
            <dt className="text-candle-muted">Shipping</dt>
            <dd>{totals.shippingInCents === 0 ? "Free" : formatPrice(totals.shippingInCents, { compact: true })}</dd>
          </div>
          <div className="flex justify-between border-t border-candle-border pt-3 text-base font-medium">
            <dt>Total</dt>
            <dd>{formatPrice(totals.totalInCents, { compact: true })}</dd>
          </div>
        </dl>

        <Button asChild size="lg" fullWidth>
          <Link href="/checkout">Checkout</Link>
        </Button>
        <p className="text-center text-xs text-candle-muted">Final prices are confirmed at checkout.</p>
      </aside>
    </div>
  );
}
