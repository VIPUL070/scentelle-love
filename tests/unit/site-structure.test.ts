import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { siteConfig } from "@/lib/config";
import { footerGroups, primaryNav, scentLinks } from "@/lib/navigation";

const ROOT = process.cwd();
const APP = path.join(ROOT, "src", "app");

function walk(directory: string): string[] {
  return readdirSync(directory).flatMap((name) => {
    const full = path.join(directory, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

/** `src/app/(store)/shop/[slug]/page.tsx` → `/shop/[slug]` (route groups are not part of the URL). */
function routeOf(file: string): string {
  const relative = path.relative(APP, path.dirname(file)).split(path.sep);
  const url = "/" + relative.filter((part) => !/^\(.+\)$/.test(part)).join("/");
  return url === "/" ? "/" : url.replace(/\/$/, "");
}

const pages = walk(APP)
  .filter((file) => /[\\/]page\.tsx$/.test(file))
  .map(routeOf);

function hasPage(href: string): boolean {
  const pathname = href.split("#")[0]?.split("?")[0] || "/";
  return pages.some((route) => {
    if (route === pathname) return true;
    const pattern = new RegExp("^" + route.replace(/\[[^\]]+\]/g, "[^/]+") + "$");
    return pattern.test(pathname);
  });
}

describe("navigation links", () => {
  const hrefs = [
    primaryNav.shop.href,
    ...primaryNav.rest.map((link) => link.href),
    ...scentLinks.map((link) => link.href),
    ...footerGroups.flatMap((group) => group.links.map((link) => link.href)),
  ];

  it("all point at a page that exists", () => {
    for (const href of hrefs) expect(hasPage(href), `${href} has no page`).toBe(true);
  });

  it("has no duplicate links inside a footer group", () => {
    for (const group of footerGroups) {
      const list = group.links.map((link) => link.href);
      expect(new Set(list).size).toBe(list.length);
    }
  });
});

describe("required pages", () => {
  it.each([
    "/", "/shop", "/shop/[slug]", "/cart", "/checkout", "/checkout/success", "/account", "/candle-care",
    "/shipping-policy", "/refund-policy", "/privacy-policy", "/terms", "/contact",
    "/admin", "/admin/orders", "/admin/products", "/admin/categories", "/admin/coupons", "/admin/subscribers",
  ])("%s exists", (route) => {
    expect(pages).toContain(route);
  });

  it("includes the sign-in and sign-up pages", () => {
    expect(pages.some((route) => route.startsWith("/sign-in"))).toBe(true);
    expect(pages.some((route) => route.startsWith("/sign-up"))).toBe(true);
  });
});

describe("site configuration", () => {
  it("asks for free shipping above the flat fee, in whole rupees", () => {
    expect(siteConfig.freeShippingThresholdInCents).toBeGreaterThan(siteConfig.flatShippingInCents);
    expect(siteConfig.freeShippingThresholdInCents % 100).toBe(0);
    expect(siteConfig.flatShippingInCents % 100).toBe(0);
  });

  it("holds unpaid stock for at least 30 minutes, the minimum Stripe allows for a Checkout Session", () => {
    expect(siteConfig.reservationMinutes).toBeGreaterThan(29);
  });

  it("keeps the order number prefix and quantity limits sane", () => {
    expect(siteConfig.orderNumberPrefix).toMatch(/^[A-Z]{2,6}$/);
    expect(siteConfig.maxQuantityPerLine).toBeGreaterThan(0);
    expect(siteConfig.lowStockThreshold).toBeGreaterThan(0);
  });

  it("states every policy term the policy pages print", () => {
    for (const key of ["legalName", "dispatchWindow", "deliveryWindow", "refundWindow", "lastUpdated"] as const) {
      expect(String(siteConfig.policies[key]).trim().length).toBeGreaterThan(0);
    }
    expect(siteConfig.policies.claimWindowDays).toBeGreaterThan(0);
  });
});

describe("environment variables", () => {
  const files = walk(path.join(ROOT, "src")).filter((file) => /\.(ts|tsx)$/.test(file));
  const used = new Set<string>();
  for (const file of files) {
    const text = readFileSync(file, "utf8");
    for (const match of text.matchAll(/(?:requireEnv|optionalEnv)\(\s*"([A-Z0-9_]+)"/g)) used.add(match[1]!);
    for (const match of text.matchAll(/process\.env\.([A-Z0-9_]+)/g)) used.add(match[1]!);
  }
  // Provided by the platform, not by us.
  for (const name of ["NODE_ENV", "NEXT_RUNTIME", "VERCEL", "VERCEL_URL", "CI"]) used.delete(name);

  const example = readFileSync(path.join(ROOT, ".env.example"), "utf8");
  const documented = new Set([...example.matchAll(/^\s*#?\s*([A-Z][A-Z0-9_]+)=/gm)].map((match) => match[1]!));

  it("documents every variable the code reads in .env.example", () => {
    const missing = [...used].filter((name) => !documented.has(name)).sort();
    expect(missing, `Add to .env.example: ${missing.join(", ")}`).toEqual([]);
  });

  it("does not leave real-looking secrets in .env.example", () => {
    expect(example).not.toMatch(/sk_live_|rzp_live_|whsec_[A-Za-z0-9]{20,}|eyJ[A-Za-z0-9]{40,}/);
  });
});

describe("repository hygiene", () => {
  it("keeps secrets out of git", () => {
    const ignore = readFileSync(path.join(ROOT, ".gitignore"), "utf8");
    expect(ignore).toMatch(/^\.env\.local$/m);
    expect(ignore).toMatch(/^node_modules\/?$/m);
    expect(existsSync(path.join(ROOT, ".env.example"))).toBe(true);
  });
});
