import "server-only";

import { auth, currentUser } from "@clerk/nextjs/server";
import type { Role } from "@prisma/client";
import { notFound } from "next/navigation";

import { ActionError } from "@/lib/action-result";
import { db } from "@/lib/db";
import { isListedAdminEmail } from "@/lib/roles";

export interface SessionUser {
  id: string;
  email: string;
  name: string | null;
  role: Role;
}

const userSelect = { id: true, email: true, name: true, role: true } as const;

/**
 * The signed-in customer as a database `User` (created on first use), or `null` for guests.
 * Never throws: if Clerk or the database is unavailable the visitor is simply treated as a guest,
 * so checkout keeps working.
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  try {
    const { userId } = await auth();
    if (!userId) return null;

    const existing = await db.user.findUnique({ where: { id: userId }, select: userSelect });
    if (existing) return existing;

    const clerkUser = await currentUser();
    const email = clerkUser?.primaryEmailAddress?.emailAddress ?? clerkUser?.emailAddresses[0]?.emailAddress;
    if (!clerkUser || !email) return null;

    const name = [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ") || null;
    const created = await db.user.upsert({
      where: { id: userId },
      create: { id: userId, email: email.toLowerCase(), name },
      update: {},
      select: userSelect,
    });
    return created;
  } catch (error) {
    // A unique-email clash with an older row, a Clerk outage, …: fall back to guest checkout.
    console.error("[auth] getSessionUser failed", error);
    return null;
  }
}

/**
 * The signed-in user, who must be an admin. The database `role` is the source of truth; an address listed in
 * `ADMIN_EMAILS` is promoted to ADMIN on first use, which is how the very first admin is created.
 * Returns `null` for guests and customers.
 */
export async function getAdminUser(): Promise<SessionUser | null> {
  const user = await getSessionUser();
  if (!user) return null;
  if (user.role === "ADMIN") return user;

  if (isListedAdminEmail(user.email, process.env.ADMIN_EMAILS)) {
    const promoted = await db.user.update({ where: { id: user.id }, data: { role: "ADMIN" }, select: userSelect });
    return promoted;
  }
  return null;
}

/** Guard for Server Actions and route handlers: throws a customer-safe error unless the caller is an admin. */
export async function assertAdmin(): Promise<SessionUser> {
  const admin = await getAdminUser();
  if (!admin) throw new ActionError("You don't have permission to do that.");
  return admin;
}

/** Guard for admin pages: anyone who isn't an admin gets a 404, so the area's existence isn't revealed. */
export async function requireAdminPage(): Promise<SessionUser> {
  const admin = await getAdminUser();
  if (!admin) notFound();
  return admin;
}
