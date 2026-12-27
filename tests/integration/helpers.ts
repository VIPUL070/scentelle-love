import type { PrismaClient } from "@prisma/client";

/**
 * Integration tests run against a REAL Postgres database that you create just for tests, e.g. a
 * second free Neon project or a local Docker container. They delete rows from every table in
 * beforeEach, so they refuse to run against anything that looks like your real database.
 *
 *   TEST_DATABASE_URL=postgresql://... npm run test:integration
 */
export const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL;

export function assertSafeTestDatabase(url: string): void {
  const real = [process.env.DATABASE_URL, process.env.DIRECT_URL].filter(Boolean);
  if (real.includes(url)) {
    throw new Error("TEST_DATABASE_URL is the same as DATABASE_URL/DIRECT_URL. Refusing to wipe your real database.");
  }
  if (!/test/i.test(url)) {
    throw new Error('TEST_DATABASE_URL must contain the word "test" (e.g. a database called candle_test) as a safety check.');
  }
}

/** Point Prisma at the test database *before* `@/lib/db` is first imported, then return that client. */
export async function connectTestDb(): Promise<PrismaClient> {
  if (!TEST_DATABASE_URL) throw new Error("TEST_DATABASE_URL is not set");
  assertSafeTestDatabase(TEST_DATABASE_URL);
  process.env.DATABASE_URL = TEST_DATABASE_URL;
  process.env.DIRECT_URL = TEST_DATABASE_URL;
  process.env.ORDER_ACCESS_SECRET = "integration-test-secret-integration-test-secret";
  return (await import("@/lib/db")).db;
}

export async function wipe(db: PrismaClient): Promise<void> {
  await db.webhookEvent.deleteMany();
  await db.orderItem.deleteMany();
  await db.order.deleteMany();
  await db.address.deleteMany();
  await db.coupon.deleteMany();
  await db.productVariant.deleteMany();
  await db.product.deleteMany();
  await db.category.deleteMany();
  await db.counter.deleteMany();
}

let counter = 0;
const next = () => ++counter;

export async function makeVariant(db: PrismaClient, inventoryCount: number, priceInCents = 50_000) {
  const n = next();
  const category = await db.category.create({ data: { name: `Cat ${n}`, slug: `cat-${n}` } });
  const product = await db.product.create({
    data: {
      title: `Candle ${n}`,
      slug: `candle-${n}`,
      description: "Test candle",
      categoryId: category.id,
      waxType: "Soy wax",
      scentFamilies: ["WOODY"],
      topNotes: [],
      heartNotes: [],
      baseNotes: [],
    },
  });
  return db.productVariant.create({
    data: { productId: product.id, title: "Small", sku: `TEST-${n}`, priceInCents, inventoryCount, images: ["/products/a.jpg"] },
  });
}

export interface SeedOrderOptions {
  lines: { variantId: string; quantity: number; priceAtSale?: number }[];
  totalInCents?: number;
  orderStatus?: "PENDING" | "PROCESSING" | "CANCELLED";
  paymentStatus?: "UNPAID" | "PAID" | "FAILED";
  paymentId?: string | null;
  couponId?: string | null;
  reservationExpiresAt?: Date | null;
  stockReleasedAt?: Date | null;
}

/** An order as checkout leaves it: stock for its lines is already reserved (taken off the variants). */
export async function makeOrder(db: PrismaClient, options: SeedOrderOptions) {
  const n = next();
  const address = await db.address.create({
    data: { fullName: "Test Buyer", street: "1 Test Street", city: "Pune", state: "Maharashtra", postalCode: "411001", phone: "9876543210" },
  });
  const subtotal = options.lines.reduce((sum, line) => sum + (line.priceAtSale ?? 50_000) * line.quantity, 0);
  return db.order.create({
    data: {
      orderNumber: `TEST-${10_000 + n}`,
      shippingAddressId: address.id,
      guestEmail: "buyer@example.com",
      subtotalInCents: subtotal,
      totalInCents: options.totalInCents ?? subtotal,
      paymentProvider: "RAZORPAY",
      paymentId: options.paymentId === undefined ? `order_test_${n}` : options.paymentId,
      orderStatus: options.orderStatus ?? "PENDING",
      paymentStatus: options.paymentStatus ?? "UNPAID",
      couponId: options.couponId ?? null,
      reservationExpiresAt: options.reservationExpiresAt ?? new Date(Date.now() + 30 * 60_000),
      stockReleasedAt: options.stockReleasedAt ?? null,
      items: { create: options.lines.map((line) => ({ variantId: line.variantId, quantity: line.quantity, priceAtSale: line.priceAtSale ?? 50_000 })) },
    },
  });
}

export async function makeCoupon(db: PrismaClient, code = "WELCOME10") {
  return db.coupon.create({ data: { code: `${code}${next()}`, discountPercent: 10 } });
}

export const stockOf = async (db: PrismaClient, variantId: string) =>
  (await db.productVariant.findUniqueOrThrow({ where: { id: variantId } })).inventoryCount;
