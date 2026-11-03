import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader, StatusPill, TableWrap, td, th } from "@/components/admin/ui";
import { Pager } from "@/components/admin/pager";
import { getOrderList, parseOrderFilters, type OrderListFilters } from "@/lib/queries/admin";
import { cn, formatDateTime, formatPrice } from "@/lib/utils";

export const metadata: Metadata = { title: "Orders" };

const TABS: { value: OrderListFilters["status"]; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "PROCESSING", label: "To ship" },
  { value: "SHIPPED", label: "Shipped" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "PENDING", label: "Awaiting payment" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "REFUNDED", label: "Refunded" },
];

function href(filters: OrderListFilters, patch: Partial<OrderListFilters>): string {
  const next = { ...filters, ...patch };
  const params = new URLSearchParams();
  if (next.status !== "ALL") params.set("status", next.status);
  if (next.q) params.set("q", next.q);
  if (next.page > 1) params.set("page", String(next.page));
  const query = params.toString();
  return query ? `/admin/orders?${query}` : "/admin/orders";
}

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const filters = parseOrderFilters(await searchParams);
  const { orders, total, pageCount } = await getOrderList(filters);

  return (
    <>
      <PageHeader title="Orders" description={`${total} ${total === 1 ? "order" : "orders"}`} />

      <form role="search" action="/admin/orders" className="mb-4 flex gap-3">
        {filters.status !== "ALL" && <input type="hidden" name="status" value={filters.status} />}
        <label htmlFor="order-search" className="sr-only">
          Search orders
        </label>
        <input
          id="order-search"
          name="q"
          defaultValue={filters.q}
          placeholder="Order number, email or name"
          className="h-11 w-full max-w-md border border-candle-border bg-candle-canvas px-4 text-sm hover:border-candle-muted/50 focus-visible:border-candle-primary"
        />
        <button type="submit" className="min-h-touch border border-candle-border px-5 text-sm hover:border-candle-primary">
          Search
        </button>
      </form>

      <nav aria-label="Filter by status" className="mb-6 flex gap-2 overflow-x-auto scrollbar-none">
        {TABS.map((tab) => (
          <Link
            key={tab.value}
            href={href(filters, { status: tab.value, page: 1 })}
            aria-current={filters.status === tab.value ? "page" : undefined}
            className={cn(
              "inline-flex min-h-touch shrink-0 items-center border px-4 text-sm transition-colors",
              filters.status === tab.value ? "border-candle-primary bg-candle-primary text-candle-canvas" : "border-candle-border hover:border-candle-primary",
            )}
          >
            {tab.label}
          </Link>
        ))}
      </nav>

      {orders.length === 0 ? (
        <p className="border border-candle-border px-5 py-14 text-center text-candle-muted">No orders match.</p>
      ) : (
        <TableWrap>
          <table className="w-full min-w-[46rem] border-collapse">
            <thead>
              <tr>
                <th className={th}>Order</th>
                <th className={th}>Placed</th>
                <th className={th}>Customer</th>
                <th className={th}>Items</th>
                <th className={th}>Status</th>
                <th className={th}>Payment</th>
                <th className={`${th} text-right`}>Total</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} className="hover:bg-candle-surface/60">
                  <td className={td}>
                    <Link href={`/admin/orders/${order.orderNumber}`} className="font-medium underline underline-offset-4">
                      {order.orderNumber}
                    </Link>
                  </td>
                  <td className={`${td} whitespace-nowrap`}>{formatDateTime(order.createdAt)}</td>
                  <td className={td}>
                    {order.shippingAddress.fullName}
                    <p className="text-xs text-candle-muted">{order.guestEmail}</p>
                  </td>
                  <td className={td}>{order.items.reduce((sum, item) => sum + item.quantity, 0)}</td>
                  <td className={td}>
                    <StatusPill status={order.orderStatus} />
                  </td>
                  <td className={td}>
                    <StatusPill status={order.paymentStatus} />
                    <p className="mt-1 text-xs text-candle-muted">{order.paymentProvider.toLowerCase()}</p>
                  </td>
                  <td className={`${td} text-right`}>{formatPrice(order.totalInCents, { compact: true })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      )}

      <Pager page={filters.page} pageCount={pageCount} hrefFor={(page) => href(filters, { page })} />
    </>
  );
}
