import type { Metadata } from "next";
import Link from "next/link";

import { ProductForm } from "@/components/admin/product-form";
import { PageHeader } from "@/components/admin/ui";
import { getCategoryOptions } from "@/lib/queries/admin";

export const metadata: Metadata = { title: "Add product" };

export default async function NewProductPage() {
  const categories = await getCategoryOptions();

  return (
    <>
      <PageHeader title="Add product" />
      {categories.length === 0 ? (
        <p className="max-w-lg border border-candle-border bg-candle-surface px-5 py-6 text-sm">
          A product needs a category.{" "}
          <Link href="/admin/categories" className="underline underline-offset-4">
            Create one first
          </Link>
          .
        </p>
      ) : (
        <ProductForm categories={categories} />
      )}
    </>
  );
}
