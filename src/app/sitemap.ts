import type { MetadataRoute } from "next";

import { siteConfig } from "@/lib/config";
import { db } from "@/lib/db";

// Product list changes when the catalog does: rebuild at most hourly.
export const revalidate = 3600;

const STATIC_PATHS = ["/", "/shop", "/candle-care", "/shipping-policy", "/refund-policy", "/privacy-policy", "/terms", "/contact"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteConfig.url.replace(/\/$/, "");
  const entries: MetadataRoute.Sitemap = STATIC_PATHS.map((path) => ({
    url: `${base}${path === "/" ? "" : path}`,
    changeFrequency: path === "/" || path === "/shop" ? "daily" : "monthly",
    priority: path === "/" ? 1 : path === "/shop" ? 0.9 : 0.5,
  }));

  try {
    const products = await db.product.findMany({
      where: { isArchived: false },
      select: { slug: true, updatedAt: true },
      orderBy: { updatedAt: "desc" },
    });
    for (const product of products) {
      entries.push({ url: `${base}/shop/${product.slug}`, lastModified: product.updatedAt, changeFrequency: "weekly", priority: 0.8 });
    }
  } catch (error) {
    // No database at build time: ship the static pages rather than failing the build.
    console.error("[sitemap] couldn't load products", error);
  }
  return entries;
}
