import { NextResponse } from "next/server";

import { getAdminUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Tells the navbar whether to show the Admin link. Never throws: any failure simply means "not admin". */
export async function GET() {
  try {
    const admin = await getAdminUser();
    return NextResponse.json({ isAdmin: admin !== null }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ isAdmin: false }, { headers: { "Cache-Control": "no-store" } });
  }
}