import type { Metadata } from "next";

import { CategoryForm } from "@/components/admin/category-form";
import { PageHeader } from "@/components/admin/ui";
import { getCategoriesWithCounts } from "@/lib/queries/admin";

export const metadata: Metadata = { title: "Categories" };

export default async function AdminCategoriesPage() {
  const categories = await getCategoriesWithCounts();

  return (
    <>
      <PageHeader title="Categories" />

      <section aria-labelledby="new-category" className="mb-12 max-w-3xl border border-candle-border bg-candle-surface p-6">
        <h2 id="new-category" className="mb-4 font-display text-2xl">
          New category
        </h2>
        <CategoryForm />
      </section>

      {categories.length === 0 ? (
        <p className="text-candle-muted">No categories yet.</p>
      ) : (
        <ul className="max-w-3xl divide-y divide-candle-border border border-candle-border">
          {categories.map((category) => (
            <li key={category.id}>
              <details className="group">
                <summary className="flex min-h-touch cursor-pointer list-none items-center justify-between gap-4 px-5 py-3 hover:bg-candle-surface/60">
                  <span>
                    <span className="font-medium">{category.name}</span>
                    <span className="ml-3 text-sm text-candle-muted">
                      {category._count.products} {category._count.products === 1 ? "product" : "products"} · /{category.slug}
                    </span>
                  </span>
                  <span className="text-sm underline underline-offset-4">Edit</span>
                </summary>
                <div className="border-t border-candle-border px-5 py-5">
                  <CategoryForm
                    category={{ id: category.id, name: category.name, slug: category.slug, description: category.description, imageUrl: category.imageUrl, productCount: category._count.products }}
                  />
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
