import { NextResponse } from "next/server";

import { optionalEnv } from "@/lib/env";
import { releaseExpiredReservations } from "@/lib/orders";
import { safeEqualHex, hmacSha256Hex } from "@/lib/payments/signature";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Cron target: cancels unpaid orders whose stock hold has expired. Vercel Cron sends `Authorization: Bearer $CRON_SECRET`. */
export async function GET(request: Request) {
  const secret = optionalEnv("CRON_SECRET");
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";

  // Compare HMACs of both values so the comparison is constant-time whatever the lengths.
  if (!secret || !safeEqualHex(hmacSha256Hex("cron", token), hmacSha256Hex("cron", secret))) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const released = await releaseExpiredReservations(200);
  return NextResponse.json({ released });
}
