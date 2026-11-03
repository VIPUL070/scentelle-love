import { siteConfig } from "@/lib/config";
import type { ProductDetailData } from "@/lib/products";

/**
 * schema.org structured data builders (pure functions, so they're unit-testable). Prices are written in
 * rupees with two decimals, as schema.org expects, from the integer paise the database stores.
 */

type JsonLdObject = Record<string, unknown>;

const rupees = (paise: number): string => (paise / 100).toFixed(2);

function absolute(url: string, base: string): string {
  return /^https?:\/\//i.test(url) ? url : `${base.replace(/\/$/, "")}${url.startsWith("/") ? url : `/${url}`}`;
}

export function productJsonLd(product: ProductDetailData, base: string = siteConfig.url): JsonLdObject {
  const variants = product.variants;
  const inStock = variants.some((variant) => variant.inventoryCount > 0);
  const prices = variants.map((variant) => variant.priceInCents);
  const images = [...new Set(variants.flatMap((variant) => variant.images))].map((url) => absolute(url, base));
  const url = absolute(`/shop/${product.slug}`, base);
  const availability = `https://schema.org/${inStock ? "InStock" : "OutOfStock"}`;

  const offers: JsonLdObject =
    variants.length > 1
      ? {
          "@type": "AggregateOffer",
          priceCurrency: siteConfig.currency,
          lowPrice: rupees(Math.min(...prices)),
          highPrice: rupees(Math.max(...prices)),
          offerCount: variants.length,
          availability,
          url,
        }
      : {
          "@type": "Offer",
          priceCurrency: siteConfig.currency,
          price: rupees(prices[0] ?? 0),
          availability,
          url,
        };

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.shortDesc ?? product.description,
    sku: variants[0]?.sku,
    category: product.categoryName,
    brand: { "@type": "Brand", name: siteConfig.name },
    ...(images.length > 0 ? { image: images } : {}),
    offers,
    ...(product.rating
      ? { aggregateRating: { "@type": "AggregateRating", ratingValue: product.rating.average, reviewCount: product.rating.count } }
      : {}),
  };
}

export function breadcrumbJsonLd(items: readonly { name: string; path: string }[], base: string = siteConfig.url): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absolute(item.path, base),
    })),
  };
}

export function organizationJsonLd(base: string = siteConfig.url): JsonLdObject[] {
  return [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: siteConfig.name,
      url: base,
      email: siteConfig.contactEmail,
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: siteConfig.name,
      url: base,
      potentialAction: {
        "@type": "SearchAction",
        target: { "@type": "EntryPoint", urlTemplate: `${base.replace(/\/$/, "")}/shop?q={search_term_string}` },
        "query-input": "required name=search_term_string",
      },
    },
  ];
}

/** JSON for a <script type="application/ld+json">. `<` is escaped so product text can never close the tag. */
export function serializeJsonLd(data: JsonLdObject | JsonLdObject[]): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
