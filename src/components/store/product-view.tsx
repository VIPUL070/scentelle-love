"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

import { ProductGallery } from "@/components/store/product-gallery";
import { QuantityStepper } from "@/components/store/quantity-stepper";
import { ScentPyramid } from "@/components/store/scent-pyramid";
import { StarRating } from "@/components/store/star-rating";
import { VariantSelector } from "@/components/store/variant-selector";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAddToCart } from "@/hooks/use-add-to-cart";
import { siteConfig } from "@/lib/config";
import { imagesForVariant, pickDefaultVariant, stockLevel, toCartItemInput, type ProductDetailData } from "@/lib/products";
import { SCENT_FAMILY_LABELS, SCENT_FAMILY_SLUGS } from "@/lib/scent";
import { discountPercentage, formatPrice } from "@/lib/utils";

interface ProductViewProps {
  product: ProductDetailData;
}

export function ProductView({ product }: ProductViewProps) {
  const addToCart = useAddToCart();
  const reduceMotion = useReducedMotion();

  const [variantId, setVariantId] = useState(() => pickDefaultVariant(product.variants)?.id ?? "");
  const [quantity, setQuantity] = useState(1);

  const variant = product.variants.find((item) => item.id === variantId) ?? product.variants[0];
  const images = useMemo(() => imagesForVariant(product.variants, variant?.id ?? ""), [product.variants, variant?.id]);

  const buyRef = useRef<HTMLDivElement>(null);
  const [showBar, setShowBar] = useState(false);

  // Sticky mobile bar: visible once the main buy button has scrolled off the top, hidden again at the footer.
  useEffect(() => {
    const target = buyRef.current;
    if (!target) return;
    let buyOffTop = false;
    let footerVisible = false;
    const update = () => setShowBar(buyOffTop && !footerVisible);

    const buyObserver = new IntersectionObserver(([entry]) => {
      if (!entry) return;
      buyOffTop = !entry.isIntersecting && entry.boundingClientRect.top < 0;
      update();
    });
    buyObserver.observe(target);

    const footer = document.querySelector("footer");
    const footerObserver = new IntersectionObserver(([entry]) => {
      if (!entry) return;
      footerVisible = entry.isIntersecting;
      update();
    });
    if (footer) footerObserver.observe(footer);

    return () => {
      buyObserver.disconnect();
      footerObserver.disconnect();
    };
  }, []);

  if (!variant) {
    return <p className="py-16 text-center text-candle-muted">This candle isn't available right now.</p>;
  }

  const level = stockLevel(variant.inventoryCount);
  const soldOut = level === "out";
  const cap = Math.min(variant.inventoryCount, siteConfig.maxQuantityPerLine);
  const savePercent = discountPercentage(variant.compareAtPrice, variant.priceInCents);

  function selectVariant(id: string) {
    setVariantId(id);
    setQuantity(1);
  }

  function handleAdd() {
    if (!variant || soldOut) return;
    addToCart(
      toCartItemInput(product, {
        id: variant.id,
        title: variant.title,
        sku: variant.sku,
        priceInCents: variant.priceInCents,
        compareAtPrice: variant.compareAtPrice,
        inventoryCount: variant.inventoryCount,
        image: variant.images[0] ?? null,
      }),
      quantity,
    );
  }

  const addLabel = soldOut ? "Sold out" : "Add to cart";
  const stockText = level === "out" ? "Sold out" : level === "low" ? `Only ${variant.inventoryCount} left` : "In stock";

  const specs: { label: string; value: string }[] = [
    { label: "Burn time", value: product.burnTime },
    { label: "Wax", value: product.waxType },
    { label: "Wick", value: product.wickType },
    { label: "SKU", value: variant.sku },
  ].filter((spec) => spec.value.trim() !== "");

  return (
    <>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] xl:gap-16">
        <ProductGallery key={variant.id} images={images} title={product.title} />

        <div className="lg:sticky lg:top-28 lg:self-start">
          <h1 className="font-display text-display-md">{product.title}</h1>

          {product.rating && (
            <a href="#reviews" className="mt-3 inline-flex min-h-touch items-center">
              <StarRating rating={product.rating.average} count={product.rating.count} showCount />
            </a>
          )}

          <p className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-2xl">{formatPrice(variant.priceInCents, { compact: true })}</span>
            {variant.compareAtPrice && (
              <s className="text-candle-muted">
                <span className="sr-only">Was </span>
                {formatPrice(variant.compareAtPrice, { compact: true })}
              </s>
            )}
            {savePercent > 0 && <Badge variant="accent">Save {savePercent}%</Badge>}
          </p>
          <p className="mt-1 text-xs text-candle-muted">Inclusive of taxes. Shipping calculated at checkout.</p>

          {product.shortDesc && <p className="mt-5 text-[1.0625rem] leading-relaxed">{product.shortDesc}</p>}

          {product.scentFamilies.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-2" aria-label="Scent families">
              {product.scentFamilies.map((family) => (
                <li key={family}>
                  <Link
                    href={`/shop?scent=${SCENT_FAMILY_SLUGS[family]}`}
                    className="inline-flex min-h-9 items-center border border-candle-border px-3 text-sm transition-colors hover:border-candle-primary"
                  >
                    {SCENT_FAMILY_LABELS[family]}
                  </Link>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-8 space-y-6">
            {product.variants.length > 1 ? (
              <VariantSelector variants={product.variants} value={variant.id} onChange={selectVariant} />
            ) : (
              <p className="text-sm text-candle-muted">
                Size: <span className="text-candle-primary">{variant.title}</span>
              </p>
            )}

            <div ref={buyRef} className="flex flex-col gap-3 sm:flex-row">
              <QuantityStepper value={quantity} max={Math.max(1, cap)} onChange={setQuantity} disabled={soldOut} />
              <Button size="lg" className="flex-1" disabled={soldOut} onClick={handleAdd}>
                {addLabel}
              </Button>
            </div>

            <p aria-live="polite" className={level === "low" ? "text-sm text-candle-accent-hover" : "text-sm text-candle-muted"}>
              {stockText}
            </p>
          </div>

          <dl className="mt-10 divide-y divide-candle-border border-y border-candle-border text-sm">
            {specs.map((spec) => (
              <div key={spec.label} className="flex justify-between gap-6 py-3">
                <dt className="text-candle-muted">{spec.label}</dt>
                <dd className="text-right">{spec.value}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-8 space-y-4 leading-relaxed text-candle-primary/90">
            {product.description.split(/\n{2,}/).map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>

          <p className="mt-6 text-sm">
            <Link href="/candle-care" className="link-underline">
              How to burn it for the longest life
            </Link>
          </p>
        </div>
      </div>

      {(product.topNotes.length > 0 || product.heartNotes.length > 0 || product.baseNotes.length > 0) && (
        <section aria-labelledby="notes-heading" className="mt-20">
          <h2 id="notes-heading" className="font-display text-3xl">
            The fragrance
          </h2>
          <ScentPyramid topNotes={product.topNotes} heartNotes={product.heartNotes} baseNotes={product.baseNotes} className="mt-8" />
        </section>
      )}

      <AnimatePresence>
        {showBar && (
          <motion.div
            initial={reduceMotion ? { opacity: 0 } : { y: "100%" }}
            animate={reduceMotion ? { opacity: 1 } : { y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { y: "100%" }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-x-0 bottom-0 z-30 border-t border-candle-border bg-candle-canvas/95 px-4 pb-safe backdrop-blur-md lg:hidden"
          >
            <div className="flex items-center gap-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-lg leading-tight">{product.title}</p>
                <p className="truncate text-xs text-candle-muted">
                  {variant.title} · {formatPrice(variant.priceInCents, { compact: true })}
                </p>
              </div>
              <Button disabled={soldOut} onClick={handleAdd}>
                {addLabel}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
