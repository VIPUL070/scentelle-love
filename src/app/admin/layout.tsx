import type { Metadata } from "next";
import Link from "next/link";
import { UserButton } from "@clerk/nextjs";

import { AdminNav } from "@/components/admin/admin-nav";
import { requireAdminPage } from "@/lib/auth";
import { siteConfig } from "@/lib/config";

export const metadata: Metadata = {
  title: { default: "Admin", template: `%s · Admin · ${siteConfig.name}` },
  robots: { index: false, follow: false },
};

// Everything here depends on who is signed in and on live data.
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const admin = await requireAdminPage();

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="border-b border-candle-border bg-candle-canvas lg:sticky lg:top-0 lg:h-dvh lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between gap-4 px-4 py-3 lg:flex-col lg:items-start lg:gap-8 lg:px-5 lg:py-6">
          <div>
            <Link href="/admin" className="font-display text-xl leading-none">
              {siteConfig.name}
            </Link>
            <p className="mt-1 text-xs text-candle-muted">Admin</p>
          </div>
          <div className="lg:hidden">
            <UserButton />
          </div>
          <div className="hidden w-full lg:block">
            <AdminNav orientation="vertical" />
          </div>
        </div>
        <div className="border-t border-candle-border px-2 py-1 lg:hidden">
          <AdminNav orientation="horizontal" />
        </div>
        <div className="hidden items-center gap-3 border-t border-candle-border px-5 py-4 lg:absolute lg:inset-x-0 lg:bottom-0 lg:flex">
          <UserButton />
          <div className="min-w-0 text-xs">
            <p className="truncate">{admin.name ?? admin.email}</p>
            <Link href="/" className="text-candle-muted underline underline-offset-4 hover:text-candle-primary">
              View store
            </Link>
          </div>
        </div>
      </aside>

      <main id="main-content" className="min-w-0 px-4 py-8 sm:px-8 lg:px-10 lg:py-10">
        {children}
      </main>
    </div>
  );
}
