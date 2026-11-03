"use client";

import { useId } from "react";

import type { ProductDetailVariant } from "@/lib/products";
import { cn, formatPrice } from "@/lib/utils";

interface VariantSelectorProps {
  variants: readonly ProductDetailVariant[];
  value: string;
  onChange: (variantId: string) => void;
}

/** Native radio inputs (free arrow-key support), styled as selectable tiles. */
export function VariantSelector({ variants, value, onChange }: VariantSelectorProps) {
  const name = useId();

  return (
    <fieldset>
      <legend className="text-sm text-candle-muted">Size</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {variants.map((variant) => {
          const soldOut = variant.inventoryCount <= 0;
          return (
            <label key={variant.id} className="relative cursor-pointer">
              <input
                type="radio"
                name={name}
                value={variant.id}
                checked={variant.id === value}
                onChange={() => onChange(variant.id)}
                className="peer sr-only"
              />
              <span
                className={cn(
                  "flex min-h-touch flex-col justify-center border border-candle-border px-4 py-2 text-sm transition-colors",
                  "hover:border-candle-primary peer-checked:border-candle-primary peer-checked:bg-candle-primary peer-checked:text-candle-canvas",
                  "peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-candle-accent",
                  soldOut && "text-candle-muted",
                )}
              >
                <span className={cn(soldOut && "line-through")}>{variant.title}</span>
                <span className="text-xs opacity-80">{soldOut ? "Sold out" : formatPrice(variant.priceInCents, { compact: true })}</span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
