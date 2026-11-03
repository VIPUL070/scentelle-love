import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { Pager } from "@/components/admin/pager";
import { PageHeader, TableWrap, td, th } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { getAdminProducts, parseProductFilters, type ProductListFilters } from "@/lib/queries/admin";
import { cn, formatPrice } from "@/lib/utils";

export const metadata: Metadata = { title: "Products" };

const TABS: { value: ProductListFilters["status"]; label: string }[] = [
  { value: "active", label: "In shop" },
  { value: "archived", label: "Archived" },
  { value: "all", label: "All" },
];

function href(filters: ProductListFilters, patch: Partial<ProductListFilters>): string {
  const next = { ...filters, ...patch };
  const params = new URLSearchParams();
  if (next.status !== "active") params.set("status", next.status);
  if (next.q) params.set("q", next.q);
  if (next.page > 1) params.set("page", String(next.page));
  const query = params.toString();
  return query ? `/admin/products?${query}` : "/admin/products";
}

export default async function AdminProductsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const filters = parseProductFilters(await searchParams);
  const { products, total, pageCount } = await getAdminProducts(filters);

  return (
    <>
      <PageHeader
        title="Products"
        description={`${total} ${total === 1 ? "product" : "products"}`}
        actions={
          <Button asChild>
            <Link href="/admin/products/new">Add product</Link>
          </Button>
        }
      />

      <form role="search" action="/admin/products" className="mb-4 flex gap-3">
        {filters.status !== "active" && <input type="hidden" name="status" value={filters.status} />}
        <label htmlFor="product-search" className="sr-only">
          Search products
        </label>
        <input
          id="product-search"
          name="q"
          defaultValue={filters.q}
          placeholder="Title, slug or SKU"
          className="h-11 w-full max-w-md border border-candle-border bg-candle-canvas px-4 text-sm hover:border-candle-muted/50 focus-visible:border-candle-primary"
        />
        <button type="submit" className="min-h-touch border border-candle-border px-5 text-sm hover:border-candle-primary">
          Search
        </button>
      </form>

      <nav aria-label="Filter by status" className="mb-6 flex gap-2">
        {TABS.map((tab) => (
          <Link
            key={tab.value}
            href={href(filters, { status: tab.value, page: 1 })}
            aria-current={filters.status === tab.value ? "page" : undefined}
            className={cn("inline-flex min-h-touch items-center border px-4 text-sm transition-colors", filters.status === tab.value ? "border-candle-primary bg-candle-primary text-candle-canvas" : "border-candle-border hover:border-candle-primary")}
          >
            {tab.label}
          </Link>
        ))}
      </nav>

      {products.length === 0 ? (
        <p className="border border-candle-border px-5 py-14 text-center text-candle-muted">No products match.</p>
      ) : (
        <TableWrap>
          <table className="w-full min-w-[40rem] border-collapse">
            <thead>
              <tr>
                <th className={th}>Product</th>
                <th className={th}>Category</th>
                <th className={th}>Sizes</th>
                <th className={th}>Price</th>
                <th className={th}>Stock</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => {
                const stock = product.variants.reduce((sum, variant) => sum + variant.inventoryCount, 0);
                const prices = product.variants.map((variant) => variant.priceInCents);
                const image = product.variants.flatMap((variant) => variant.images)[0];
                const low = Math.min(...prices);
                const high = Math.max(...prices);
                return (
                  <tr key={product.id} className="hover:bg-candle-surface/60">
                    <td className={td}>
                      <div className="flex items-center gap-3">
                        <div className="relative size-12 shrink-0 bg-candle-surface">{image && <Image src={image} alt="" fill sizes="48px" className="object-cover" />}</div>
                        <div className="min-w-0">
                          <Link href={`/admin/products/${product.id}`} className="font-medium underline underline-offset-4">
                            {product.title}
                          </Link>
                          <p className="text-xs text-candle-muted">
                            {product.isArchived ? "Archived" : product.isFeatured ? "Featured" : `/${product.slug}`}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className={td}>{product.category.name}</td>
                    <td className={td}>{product.variants.length}</td>
                    <td className={`${td} whitespace-nowrap`}>
                      {prices.length === 0 ? "—" : low === high ? formatPrice(low, { compact: true }) : `${formatPrice(low, { compact: true })} – ${formatPrice(high, { compact: true })}`}
                    </td>
                    <td className={td}>
                      <span className={stock === 0 ? "text-destructive" : undefined}>{stock === 0 ? "Sold out" : stock}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </TableWrap>
      )}

      <Pager page={filters.page} pageCount={pageCount} hrefFor={(page) => href(filters, { page })} />
    </>
  );
}
