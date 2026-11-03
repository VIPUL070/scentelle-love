"use client";

import { useState, useTransition } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";

import { applyCouponCode } from "@/app/actions/cart";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCart, useCartCoupon, useCartItems } from "@/hooks/use-cart";
import { evaluateCoupon } from "@/lib/pricing";
import { formatPrice } from "@/lib/utils";

interface CouponBoxProps {
  subtotalInCents: number;
}

export function CouponBox({ subtotalInCents }: CouponBoxProps) {
  const items = useCartItems();
  const coupon = useCartCoupon();
  const applyCoupon = useCart((state) => state.applyCoupon);
  const clearCoupon = useCart((state) => state.clearCoupon);

  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (coupon) {
    const { discountInCents, reason } = evaluateCoupon(subtotalInCents, coupon);
    return (
      <div className="flex items-center justify-between gap-3 border border-candle-border bg-candle-surface px-4 py-3 text-sm">
        <div>
          <p className="font-medium">{coupon.code}</p>
          <p className="text-candle-muted">
            {reason ?? `You save ${formatPrice(discountInCents, { compact: true })}`}
          </p>
        </div>
        <button
          type="button"
          aria-label={`Remove code ${coupon.code}`}
          onClick={() => clearCoupon()}
          className="-mr-2 inline-flex size-11 items-center justify-center text-candle-muted hover:text-candle-primary"
        >
          <X className="size-4" strokeWidth={1.5} />
        </button>
      </div>
    );
  }

  function submit() {
    if (code.trim() === "" || isPending) return;
    setError(null);

    startTransition(async () => {
      const result = await applyCouponCode({
        code,
        items: items.map((item) => ({ variantId: item.variantId, quantity: item.quantity })),
      });
      if (!result.success) {
        setError(result.error);
        return;
      }
      applyCoupon(result.data);
      setCode("");
      toast.success(`Code ${result.data.code} applied`);
    });
  }

  return (
    // A div, not a <form>: this box also sits inside the checkout form, and forms can't nest.
    <div>
      <label htmlFor="coupon-code" className="sr-only">
        Discount code
      </label>
      <div className="flex gap-2">
        <Input
          id="coupon-code"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              submit();
            }
          }}
          placeholder="Discount code"
          autoCapitalize="characters"
          autoComplete="off"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "coupon-error" : undefined}
        />
        <Button type="button" variant="outline" loading={isPending} disabled={code.trim() === ""} onClick={submit}>
          Apply
        </Button>
      </div>
      {error && (
        <p id="coupon-error" role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
