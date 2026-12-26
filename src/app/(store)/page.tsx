import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { JsonLd } from "@/components/seo/json-ld";
import { HeroCandle } from "@/components/store/hero-candle";
import { ProductCard } from "@/components/store/product-card";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/lib/config";
import { getFeaturedProducts } from "@/lib/queries/products";
import { organizationJsonLd } from "@/lib/seo";
import { siteImages } from "@/lib/site-images";
import {
  SCENT_FAMILIES,
  SCENT_FAMILY_DESCRIPTIONS,
  SCENT_FAMILY_LABELS,
  SCENT_FAMILY_SLUGS,
  type ScentFamilyValue,
} from "@/lib/scent";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

/** Re-render the best-seller row at most every 5 minutes. */
export const revalidate = 300;

/** Tile colours for the scent wheel. Full class strings so Tailwind can see them. */
const SCENT_TILES: Record<ScentFamilyValue, { surface: string; text: string; muted: string }> = {
  WOODY: {
    surface: "bg-[linear-gradient(160deg,#4a3b30_0%,#2b2320_100%)]",
    text: "text-candle-canvas",
    muted: "text-candle-canvas/70",
  },
  FLORAL: {
    surface: "bg-[linear-gradient(160deg,#ecd5cb_0%,#d9aea3_100%)]",
    text: "text-candle-primary",
    muted: "text-candle-primary/70",
  },
  FRESH: {
    surface: "bg-[linear-gradient(160deg,#d6e6ec_0%,#93b9c8_100%)]",
    text: "text-candle-primary",
    muted: "text-candle-primary/70",
  },
  SWEET_FRUITY: {
    surface: "bg-[linear-gradient(160deg,#e3939f_0%,#a84a63_100%)]",
    text: "text-candle-canvas",
    muted: "text-candle-canvas/75",
  },
};

export default async function HomePage() {
  const featured = await getFeaturedProducts(4);

  return (
    <>
      <JsonLd data={organizationJsonLd()} />
      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-candle-night text-candle-canvas">
        <div className="container-page grid items-center gap-6 py-14 sm:py-20 lg:min-h-[40rem] lg:grid-cols-[1.15fr_1fr] lg:gap-10 lg:py-16">
          <div className="max-w-xl">
            <h1 className="text-balance font-display text-display-xl font-medium text-candle-canvas">
              Light that takes its time.
            </h1>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-candle-canvas/75">
              Hand-poured soy candles in clear jars and sculpted shapes, in six fragrances and made in small batches.
            </p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Button asChild variant="invert" size="lg">
                <Link href="/shop">Shop candles</Link>
              </Button>
              <Button asChild variant="outline-invert" size="lg">
                <Link href="#scents">Find your scent</Link>
              </Button>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[22rem] lg:max-w-none">
            {siteImages.hero ? (
              <div className="relative mx-auto aspect-[4/5] w-full max-w-[22rem] overflow-hidden lg:max-w-none">
                <Image
                  src={siteImages.hero}
                  alt={`${siteConfig.name} candles`}
                  fill
                  priority
                  sizes="(min-width: 1024px) 45vw, 90vw"
                  className="object-cover"
                />
              </div>
            ) : (
              <HeroCandle className="mx-auto h-[24rem] w-auto lg:h-[34rem]" />
            )}
          </div>
        </div>
      </section>

      {/* ── Scent wheel ──────────────────────────────────────────────── */}
      <section id="scents" className="container-page scroll-mt-24 pt-20 sm:pt-28">
        <div className="max-w-xl">
          <h2 className="font-display text-display-md">Find your scent</h2>
          <p className="mt-3 text-candle-muted">
            Every candle belongs to a scent family. Start with the one you reach for, then explore.
          </p>
        </div>

        <ul className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {SCENT_FAMILIES.map((family, index) => {
            const tile = SCENT_TILES[family];
            const photo = siteImages.scents[family];
            return (
              <li key={family} className={cn(index % 2 === 1 && "lg:translate-y-10")}>
                <Link
                  href={`/shop?scent=${SCENT_FAMILY_SLUGS[family]}`}
                  className={cn(
                    "keep-light group relative flex aspect-[3/4] flex-col justify-end overflow-hidden p-5 transition-transform duration-500 ease-luxe hover:-translate-y-1 sm:p-6",
                    tile.surface,
                    photo ? "text-candle-canvas" : tile.text,
                  )}
                >
                  {photo && (
                    <>
                      <Image
                        src={photo}
                        alt=""
                        fill
                        sizes="(min-width: 1024px) 25vw, 50vw"
                        className="object-cover transition-transform duration-700 ease-luxe group-hover:scale-105"
                      />
                      <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                    </>
                  )}
                  <span className="relative font-display text-[1.75rem] font-medium leading-none sm:text-4xl">
                    {SCENT_FAMILY_LABELS[family]}
                  </span>
                  <span className={cn("relative mt-2 text-sm leading-snug", photo ? "text-candle-canvas/85" : tile.muted)}>
                    {SCENT_FAMILY_DESCRIPTIONS[family]}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {/* ── Best sellers ─────────────────────────────────────────────── */}
      <section className="container-page pt-24 sm:pt-32">
        <h2 className="section-title">Weekly best sellers</h2>

        {featured.length > 0 ? (
          <>
            <div className="mt-12 grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
              {featured.map((product, index) => (
                <ProductCard key={product.id} product={product} priority={index < 2} />
              ))}
            </div>
            <div className="mt-12 flex justify-center">
              <Button asChild variant="outline" size="lg">
                <Link href="/shop">View all candles</Link>
              </Button>
            </div>
          </>
        ) : (
          <div className="mx-auto mt-12 max-w-lg border border-dashed border-candle-border px-6 py-14 text-center">
            <p className="font-display text-2xl">New candles are on their way</p>
            <p className="mt-2 text-candle-muted">Browse the shop to see everything that is available now.</p>
            <Button asChild className="mt-6">
              <Link href="/shop">Browse the shop</Link>
            </Button>
          </div>
        )}
      </section>

      {/* ── Story ────────────────────────────────────────────────────── */}
      <section id="story" className="mt-28 scroll-mt-24 sm:mt-40">
        <div className="grid lg:grid-cols-2">
          <div className="relative flex min-h-[26rem] items-end overflow-hidden bg-candle-night p-8 text-candle-canvas sm:p-14 lg:min-h-[34rem]">
            <div
              aria-hidden="true"
              className="absolute -right-16 -top-20 size-[26rem] rounded-full bg-[radial-gradient(circle,rgba(196,154,108,0.45)_0%,rgba(196,154,108,0)_65%)]"
            />
            <p className="relative max-w-sm font-display text-3xl leading-snug sm:text-4xl">
              Every jar is poured by hand, one small batch at a time.
            </p>
          </div>

          <div className="flex items-center bg-candle-surface px-6 py-14 sm:px-14 lg:py-20">
            <div className="max-w-md">
              <h2 className="font-display text-display-md">Made slowly, on purpose</h2>
              <div className="mt-6 space-y-4 leading-relaxed text-candle-muted">
                <p>
                  We pour soy wax by hand into clear glass jars and hand-finished shapes: teddies, butterflies and
                  flower charms, made in small batches.
                </p>
                <p>
                  Six fragrances, from white oudh and sandalwood to berry bliss and fountain blue, so there is one for
                  every mood.
                </p>
              </div>
              <Button asChild variant="outline" className="mt-8">
                <Link href="/candle-care">Read the candle care guide</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
