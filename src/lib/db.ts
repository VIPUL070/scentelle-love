import "server-only";

import { PrismaClient } from "@prisma/client";

/**
 * Prisma client singleton.
 *
 * In development Next.js hot-reloads modules, which would otherwise create a new
 * PrismaClient (and a new connection pool) on every save until Postgres runs out of
 * connections. Parking the instance on `globalThis` keeps exactly one client alive.
 *
 * In production (Vercel serverless) each lambda instance builds one client at cold start.
 * Use the pooled `DATABASE_URL` (Neon / Supabase pgbouncer) for the app and `DIRECT_URL`
 * only for migrations: see prisma/schema.prisma.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db: PrismaClient =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
}

/** Transaction client type, for helpers that accept the `tx` handed out by `db.$transaction`. */
export type TxClient = Parameters<Parameters<PrismaClient["$transaction"]>[0]>[0];
