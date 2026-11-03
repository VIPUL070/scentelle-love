import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { JsonLd } from "@/components/seo/json-ld";
import { ProductCard } from "@/components/store/product-card";
import { ProductReviews } from "@/components/store/product-reviews";
import { ProductView } from "@/components/store/product-view";
import { getProductBySlug, getProductReviews, getRelatedProducts } from "@/lib/queries/products";
import { breadcrumbJsonLd, productJsonLd } from "@/lib/seo";
import { truncate } from "@/lib/utils";

export const revalidate = 60;

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug).catch(() => null);
  if (!product) return { title: "Candle not found", robots: { index: false } };

  const description = truncate(product.shortDesc ?? product.description, 160);
  const image = product.variants.flatMap((variant) => variant.images)[0];
  return {
    title: product.title,
    description,
    alternates: { canonical: `/shop/${product.slug}` },
    openGraph: { title: product.title, description, type: "website", images: image ? [{ url: image }] : undefined },
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const [{ summary, reviews }, related] = await Promise.all([getProductReviews(product.id), getRelatedProducts(product, 4)]);

  return (
    <div className="container-page py-8 sm:py-12">
      <JsonLd
        data={[
          productJsonLd(product),
          breadcrumbJsonLd([
            { name: "Shop", path: "/shop" },
            { name: product.categoryName, path: `/shop?category=${product.categorySlug}` },
            { name: product.title, path: `/shop/${product.slug}` },
          ]),
        ]}
      />
      <nav aria-label="Breadcrumb" className="mb-8 text-sm text-candle-muted">
        <ol className="flex flex-wrap items-center gap-x-2">
          <li>
            <Link href="/shop" className="hover:text-candle-primary">
              Shop
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href={`/shop?category=${product.categorySlug}`} className="hover:text-candle-primary">
              {product.categoryName}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-candle-primary">
            {product.title}
          </li>
        </ol>
      </nav>

      <ProductView product={product} />
      <ProductReviews summary={summary} reviews={reviews} />

      {related.length > 0 && (
        <section aria-labelledby="related-heading" className="mt-24">
          <h2 id="related-heading" className="font-display text-3xl">
            You may also like
          </h2>
          <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-6 lg:grid-cols-4">
            {related.map((item) => (
              <li key={item.id} className="flex">
                <ProductCard product={item} className="w-full" />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
