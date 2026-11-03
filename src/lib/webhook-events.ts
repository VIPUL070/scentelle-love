import "server-only";

import type { Prisma } from "@prisma/client";

import { db } from "@/lib/db";

export type WebhookResult = "processed" | "duplicate";

function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: unknown }).code === "P2002";
}

/**
 * Run `handler` at most once per gateway event id, however many times the gateway delivers it.
 *
 * The event row is inserted first (the primary key is the idempotency key). A repeat of an event that
 * finished is acknowledged without running again; a repeat of one that crashed half-way runs again, and
 * the handlers themselves are idempotent, so that's safe. If `handler` throws, the row stays
 * `processed: false` and the error propagates so the route answers 500 and the gateway retries.
 */
export async function processWebhookOnce(
  event: { id: string; type: string; payload: Prisma.InputJsonValue },
  handler: () => Promise<void>,
): Promise<WebhookResult> {
  try {
    await db.webhookEvent.create({ data: { id: event.id, eventType: event.type, payload: event.payload } });
  } catch (error) {
    if (!isUniqueViolation(error)) throw error;
    const existing = await db.webhookEvent.findUnique({ where: { id: event.id }, select: { processed: true } });
    if (existing?.processed) return "duplicate";
  }

  await handler();
  await db.webhookEvent.update({ where: { id: event.id }, data: { processed: true } });
  return "processed";
}
