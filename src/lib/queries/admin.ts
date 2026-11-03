import "server-only";

import type { OrderStatus, Prisma } from "@prisma/client";

import { siteConfig } from "@/lib/config";
import { db } from "@/lib/db";

export const ADMIN_PAGE_SIZE = 20;

const DAY_MS = 86_400_000;

export async function getDashboardData() {
  const since = new Date(Date.now() - 30 * DAY_MS);
  // Revenue counts money actually kept: paid orders that were not cancelled or refunded.
  const kept: OrderStatus[] = ["PROCESSING", "SHIPPED", "DELIVERED"];

  const [revenue, toShip, refundNeeded, subscribers, recentOrders, lowStock] = await Promise.all([
    db.order.aggregate({
      where: { paymentStatus: "PAID", orderStatus: { in: kept }, createdAt: { gte: since } },
      _sum: { totalInCents: true },
      _count: { _all: true },
    }),
    db.order.count({ where: { orderStatus: "PROCESSING", paymentStatus: "PAID" } }),
    db.order.count({ where: { orderStatus: "CANCELLED", paymentStatus: "PAID" } }),
    db.subscriber.count({ where: { createdAt: { gte: since } } }),
    db.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      select: { id: true, orderNumber: true, createdAt: true, totalInCents: true, orderStatus: true, paymentStatus: true, guestEmail: true },
    }),
    db.productVariant.findMany({
      where: { inventoryCount: { lt: siteConfig.lowStockThreshold }, product: { isArchived: false } },
      orderBy: { inventoryCount: "asc" },
      take: 8,
      select: { id: true, title: true, inventoryCount: true, product: { select: { id: true, title: true } } },
    }),
  ]);

  const revenueInCents = revenue._sum.totalInCents ?? 0;
  const orderCount = revenue._count._all;
  return {
    revenueInCents,
    orderCount,
    averageOrderInCents: orderCount > 0 ? Math.round(revenueInCents / orderCount) : 0,
    toShip,
    refundNeeded,
    subscribers,
    recentOrders,
    lowStock,
  };
}

export interface OrderListFilters {
  status: OrderStatus | "ALL";
  q: string;
  page: number;
}

const ORDER_STATUSES: readonly OrderStatus[] = ["PENDING", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"];

export function parseOrderFilters(raw: { status?: string | string[]; q?: string | string[]; page?: string | string[] }): OrderListFilters {
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const status = ORDER_STATUSES.find((s) => s === first(raw.status)) ?? "ALL";
  const page = Number.parseInt(first(raw.page) ?? "1", 10);
  return {
    status,
    q: (first(raw.q) ?? "").trim().slice(0, 80),
    page: Number.isFinite(page) && page >= 1 ? Math.min(page, 1000) : 1,
  };
}

export async function getOrderList(filters: OrderListFilters) {
  const where: Prisma.OrderWhereInput = {
    ...(filters.status !== "ALL" ? { orderStatus: filters.status } : {}),
    ...(filters.q
      ? {
          OR: [
            { orderNumber: { contains: filters.q, mode: "insensitive" } },
            { guestEmail: { contains: filters.q, mode: "insensitive" } },
            { shippingAddress: { fullName: { contains: filters.q, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const [total, orders] = await Promise.all([
    db.order.count({ where }),
    db.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (filters.page - 1) * ADMIN_PAGE_SIZE,
      take: ADMIN_PAGE_SIZE,
      select: {
        id: true,
        orderNumber: true,
        createdAt: true,
        totalInCents: true,
        orderStatus: true,
        paymentStatus: true,
        paymentProvider: true,
        guestEmail: true,
        shippingAddress: { select: { fullName: true } },
        items: { select: { quantity: true } },
      },
    }),
  ]);

  return { orders, total, pageCount: Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE)) };
}

export function getOrderDetail(orderNumber: string) {
  return db.order.findUnique({
    where: { orderNumber },
    include: {
      shippingAddress: true,
      coupon: { select: { code: true } },
      items: { include: { variant: { select: { title: true, sku: true, images: true, product: { select: { title: true, slug: true } } } } } },
    },
  });
}

/* ──────────────────────────────────────────────────────────────────────────
 * Products, categories, coupons, subscribers
 * ────────────────────────────────────────────────────────────────────────── */

export interface ProductListFilters {
  status: "active" | "archived" | "all";
  q: string;
  page: number;
}

export function parseProductFilters(raw: { status?: string | string[]; q?: string | string[]; page?: string | string[] }): ProductListFilters {
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const status = first(raw.status) === "archived" ? "archived" : first(raw.status) === "all" ? "all" : "active";
  const page = Number.parseInt(first(raw.page) ?? "1", 10);
  return { status, q: (first(raw.q) ?? "").trim().slice(0, 80), page: Number.isFinite(page) && page >= 1 ? Math.min(page, 1000) : 1 };
}

export async function getAdminProducts(filters: ProductListFilters) {
  const where: Prisma.ProductWhereInput = {
    ...(filters.status === "active" ? { isArchived: false } : filters.status === "archived" ? { isArchived: true } : {}),
    ...(filters.q
      ? { OR: [{ title: { contains: filters.q, mode: "insensitive" } }, { slug: { contains: filters.q, mode: "insensitive" } }, { variants: { some: { sku: { contains: filters.q, mode: "insensitive" } } } }] }
      : {}),
  };
  const [total, products] = await Promise.all([
    db.product.count({ where }),
    db.product.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (filters.page - 1) * ADMIN_PAGE_SIZE,
      take: ADMIN_PAGE_SIZE,
      select: {
        id: true,
        title: true,
        slug: true,
        isArchived: true,
        isFeatured: true,
        category: { select: { name: true } },
        variants: { select: { priceInCents: true, inventoryCount: true, images: true }, orderBy: { priceInCents: "asc" } },
      },
    }),
  ]);
  return { products, total, pageCount: Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE)) };
}

export function getAdminProduct(id: string) {
  return db.product.findUnique({ where: { id }, include: { variants: { orderBy: { priceInCents: "asc" } } } });
}

export function getCategoryOptions() {
  return db.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });
}

export function getCategoriesWithCounts() {
  return db.category.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, slug: true, description: true, imageUrl: true, _count: { select: { products: true } } },
  });
}

export function getCoupons() {
  return db.coupon.findMany({ orderBy: { createdAt: "desc" }, include: { _count: { select: { orders: true } } } });
}

export function getCoupon(id: string) {
  return db.coupon.findUnique({ where: { id } });
}

export async function getSubscriberPage(page: number) {
  const [total, subscribers] = await Promise.all([
    db.subscriber.count(),
    db.subscriber.findMany({ orderBy: { createdAt: "desc" }, skip: (page - 1) * 50, take: 50 }),
  ]);
  return { subscribers, total, pageCount: Math.max(1, Math.ceil(total / 50)) };
}
