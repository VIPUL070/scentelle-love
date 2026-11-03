"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, Flame } from "lucide-react";

import { StarRating } from "@/components/store/star-rating";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAddToCart } from "@/hooks/use-add-to-cart";
import { toCartItemInput, type ProductCardData } from "@/lib/products";
import { cn, discountPercentage, formatPrice } from "@/lib/utils";

interface ProductCardProps {
  product: ProductCardData;
  /** Set on above-the-fold tiles so their images load eagerly. */
  priority?: boolean;
  sizes?: string;
  className?: string;
}

const DEFAULT_SIZES = "(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw";

export function ProductCard({ product, priority = false, sizes = DEFAULT_SIZES, className }: ProductCardProps) {
  const addToCart = useAddToCart();
  const [justAdded, setJustAdded] = useState(false);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (resetTimer.current) clearTimeout(resetTimer.current);
    },
    [],
  );

  const href = `/shop/${product.slug}`;
  const [primaryImage, secondaryImage] = product.images;
  const savePercent = discountPercentage(product.compareAtPrice, product.priceInCents);
  const notes = product.topNotes.slice(0, 3).join(", ") || product.categoryName;

  function handleAdd() {
    if (!product.defaultVariant) return;
    const result = addToCart(toCartItemInput(product, product.defaultVariant));
    if (result.ok) {
      setJustAdded(true);
      if (resetTimer.current) clearTimeout(resetTimer.current);
      resetTimer.current = setTimeout(() => setJustAdded(false), 1800);
    }
  }

  return (
    <article className={cn("group flex flex-col", className)}>
      <div className="relative aspect-[4/5] overflow-hidden bg-candle-surface">
        {/* Decorative duplicate of the title link: skipped by keyboard and screen readers. */}
        <Link href={href} tabIndex={-1} aria-hidden="true" className="absolute inset-0 block">
          {primaryImage ? (
            <>
              <Image
                src={primaryImage}
                alt=""
                fill
                sizes={sizes}
                priority={priority}
                className={cn("object-cover transition-transform duration-700 ease-luxe group-hover:scale-[1.03]", !product.inStock && "opacity-60")}
              />
              {secondaryImage && (
                <Image
                  src={secondaryImage}
                  alt=""
                  fill
                  sizes={sizes}
                  className="object-cover opacity-0 transition-opacity duration-700 ease-luxe group-hover:opacity-100"
                />
              )}
            </>
          ) : (
            <span className="absolute inset-0 grid place-items-center">
              <Flame className="size-10 text-candle-accent/60" strokeWidth={1} />
            </span>
          )}
        </Link>

        <div className="pointer-events-none absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {!product.inStock ? (
            <Badge variant="dark">Sold out</Badge>
          ) : (
            <>
              {savePercent > 0 && <Badge variant="accent">Save {savePercent}%</Badge>}
              {product.lowStock && <Badge variant="muted">Only {product.totalStock} left</Badge>}
            </>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-1 flex-col items-center text-center">
        <h3 className="font-display text-xl font-medium leading-tight">
          <Link href={href} className="transition-colors hover:text-candle-accent-hover">
            {product.title}
          </Link>
        </h3>

        {notes && <p className="mt-1 text-sm text-candle-muted">{notes}</p>}

        {product.rating && (
          <StarRating rating={product.rating.average} count={product.rating.count} showCount className="mt-2" />
        )}

        <p className="mt-2 flex items-baseline gap-2 text-[0.9375rem]">
          {product.hasPriceRange && <span className="text-sm text-candle-muted">From</span>}
          <span className="font-medium">{formatPrice(product.priceInCents, { compact: true })}</span>
          {product.compareAtPrice && (
            <s className="text-sm text-candle-muted">
              <span className="sr-only">Was </span>
              {formatPrice(product.compareAtPrice, { compact: true })}
            </s>
          )}
        </p>

        <div className="mt-auto w-full pt-4">
          {!product.inStock ? (
            <Button variant="outline" fullWidth disabled>
              Sold out
            </Button>
          ) : product.variantCount > 1 ? (
            // Several sizes: let the customer choose rather than silently adding the smallest.
            <Button variant="outline" fullWidth asChild>
              <Link href={href}>Choose size</Link>
            </Button>
          ) : (
            <Button fullWidth onClick={handleAdd} aria-live="polite">
              {justAdded ? (
                <>
                  <Check aria-hidden="true" /> Added
                </>
              ) : (
                "Add to cart"
              )}
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
