"use client";

import Image from "next/image";
import Link from "next/link";
import { Flame, X } from "lucide-react";
import { toast } from "sonner";

import { QuantityStepper } from "@/components/store/quantity-stepper";
import { useCart, type CartItem } from "@/hooks/use-cart";
import { formatPrice } from "@/lib/utils";

interface CartLineProps {
  item: CartItem;
  /** Runs when the customer follows the product link (the drawer closes itself). */
  onNavigate?: () => void;
}

export function CartLine({ item, onNavigate }: CartLineProps) {
  const updateQuantity = useCart((state) => state.updateQuantity);
  const removeItem = useCart((state) => state.removeItem);
  const href = `/shop/${item.productSlug}`;

  function handleQuantity(next: number) {
    if (updateQuantity(item.variantId, next) === "clamped") {
      toast.info(`Only ${item.maxQuantity} available`, { description: item.productTitle });
    }
  }

  return (
    <li className="flex gap-4 py-5">
      <Link href={href} onClick={onNavigate} tabIndex={-1} aria-hidden="true" className="relative block size-24 shrink-0 bg-candle-surface">
        {item.image ? (
          <Image src={item.image} alt="" fill sizes="96px" className="object-cover" />
        ) : (
          <span className="absolute inset-0 grid place-items-center">
            <Flame className="size-6 text-candle-accent/60" strokeWidth={1} />
          </span>
        )}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link href={href} onClick={onNavigate} className="block font-display text-lg leading-tight hover:text-candle-accent-hover">
              {item.productTitle}
            </Link>
            <p className="mt-0.5 text-sm text-candle-muted">{item.variantTitle}</p>
          </div>
          <button
            type="button"
            aria-label={`Remove ${item.productTitle}`}
            onClick={() => removeItem(item.variantId)}
            className="-mr-2 -mt-2 inline-flex size-11 shrink-0 items-center justify-center text-candle-muted transition-colors hover:text-candle-primary"
          >
            <X className="size-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="mt-auto flex items-end justify-between gap-3 pt-3">
          <QuantityStepper
            value={item.quantity}
            max={item.maxQuantity}
            onChange={handleQuantity}
            label={`Quantity of ${item.productTitle}`}
          />
          <p className="text-[0.9375rem]">
            {formatPrice(item.priceInCents * item.quantity, { compact: true })}
          </p>
        </div>
      </div>
    </li>
  );
}
