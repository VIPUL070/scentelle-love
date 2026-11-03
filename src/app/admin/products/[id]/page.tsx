import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ProductForm } from "@/components/admin/product-form";
import { PageHeader } from "@/components/admin/ui";
import { fromProduct } from "@/lib/admin-product-form";
import { getAdminProduct, getCategoryOptions } from "@/lib/queries/admin";

export const metadata: Metadata = { title: "Edit product" };

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [product, categories] = await Promise.all([getAdminProduct(id), getCategoryOptions()]);
  if (!product) notFound();

  return (
    <>
      <p className="mb-4 text-sm">
        <Link href="/admin/products" className="text-candle-muted underline underline-offset-4 hover:text-candle-primary">
          All products
        </Link>
      </p>
      <PageHeader
        title={product.title}
        description={product.isArchived ? "Archived: hidden from the shop." : undefined}
        actions={
          !product.isArchived && (
            <Link href={`/shop/${product.slug}`} className="text-sm underline underline-offset-4" target="_blank">
              View in shop
            </Link>
          )
        }
      />
      {/* Remount when the saved data changes so the form always reflects what's stored. */}
      <ProductForm key={product.updatedAt.toISOString()} productId={product.id} initialValues={fromProduct(product)} categories={categories} />
    </>
  );
}
