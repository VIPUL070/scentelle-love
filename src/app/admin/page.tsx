import Link from "next/link";

import { PageHeader, StatTile, StatusPill, TableWrap, td, th } from "@/components/admin/ui";
import { getDashboardData } from "@/lib/queries/admin";
import { formatDate, formatPrice } from "@/lib/utils";

export default async function AdminDashboardPage() {
  const data = await getDashboardData();

  return (
    <>
      <PageHeader title="Dashboard" description="The last 30 days." />

      <section aria-label="Key numbers" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Revenue" value={formatPrice(data.revenueInCents, { compact: true })} hint="Paid orders, not cancelled or refunded" />
        <StatTile label="Orders" value={String(data.orderCount)} hint={data.orderCount > 0 ? `Average ${formatPrice(data.averageOrderInCents, { compact: true })}` : undefined} />
        <StatTile label="To ship" value={String(data.toShip)} hint="Paid, waiting to be sent" tone={data.toShip > 0 ? "alert" : "default"} />
        <StatTile label="New subscribers" value={String(data.subscribers)} />
      </section>

      {data.refundNeeded > 0 && (
        <p role="status" className="mt-6 border border-candle-accent bg-candle-surface px-5 py-4 text-sm">
          {data.refundNeeded} {data.refundNeeded === 1 ? "order was" : "orders were"} paid but cancelled and {data.refundNeeded === 1 ? "needs" : "need"} a refund.{" "}
          <Link href="/admin/orders?status=CANCELLED" className="underline underline-offset-4">
            Review cancelled orders
          </Link>
        </p>
      )}

      <div className="mt-10 grid gap-10 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section aria-labelledby="recent-orders">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 id="recent-orders" className="font-display text-2xl">
              Recent orders
            </h2>
            <Link href="/admin/orders" className="text-sm underline underline-offset-4">
              All orders
            </Link>
          </div>
          {data.recentOrders.length === 0 ? (
            <p className="border border-candle-border px-5 py-10 text-center text-candle-muted">No orders yet.</p>
          ) : (
            <TableWrap>
              <table className="w-full min-w-[34rem] border-collapse">
                <thead>
                  <tr>
                    <th className={th}>Order</th>
                    <th className={th}>Date</th>
                    <th className={th}>Status</th>
                    <th className={`${th} text-right`}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentOrders.map((order) => (
                    <tr key={order.id}>
                      <td className={td}>
                        <Link href={`/admin/orders/${order.orderNumber}`} className="underline underline-offset-4">
                          {order.orderNumber}
                        </Link>
                        <p className="text-xs text-candle-muted">{order.guestEmail}</p>
                      </td>
                      <td className={td}>{formatDate(order.createdAt)}</td>
                      <td className={td}>
                        <StatusPill status={order.paymentStatus === "PAID" || order.orderStatus !== "PENDING" ? order.orderStatus : order.paymentStatus} />
                      </td>
                      <td className={`${td} text-right`}>{formatPrice(order.totalInCents, { compact: true })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          )}
        </section>

        <section aria-labelledby="low-stock">
          <h2 id="low-stock" className="mb-4 font-display text-2xl">
            Running low
          </h2>
          {data.lowStock.length === 0 ? (
            <p className="border border-candle-border px-5 py-10 text-center text-candle-muted">Everything is well stocked.</p>
          ) : (
            <ul className="divide-y divide-candle-border border border-candle-border">
              {data.lowStock.map((variant) => (
                <li key={variant.id} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                  <Link href={`/admin/products/${variant.product.id}`} className="min-w-0">
                    <span className="block truncate underline underline-offset-4">{variant.product.title}</span>
                    <span className="block truncate text-xs text-candle-muted">{variant.title}</span>
                  </Link>
                  <span className={variant.inventoryCount === 0 ? "text-destructive" : undefined}>
                    {variant.inventoryCount === 0 ? "Sold out" : `${variant.inventoryCount} left`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
