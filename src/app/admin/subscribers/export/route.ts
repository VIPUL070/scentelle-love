import { NextResponse } from "next/server";

import { getAdminUser } from "@/lib/auth";
import { toCsv } from "@/lib/csv";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** All subscribers as a CSV download. Admin only: anyone else gets a 404, like the rest of /admin. */
export async function GET() {
  const admin = await getAdminUser();
  if (!admin) return new NextResponse("Not found", { status: 404 });

  const subscribers = await db.subscriber.findMany({ orderBy: { createdAt: "desc" } });
  const csv = toCsv(
    ["email", "source", "signed_up_at"],
    subscribers.map((subscriber) => [subscriber.email, subscriber.source, subscriber.createdAt]),
  );

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="subscribers-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
