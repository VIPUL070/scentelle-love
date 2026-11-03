import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

import { siteConfig } from "@/lib/config";

/** Merge conditional class names and resolve Tailwind conflicts. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

const currencyFormatter = new Intl.NumberFormat(siteConfig.locale, {
  style: "currency",
  currency: siteConfig.currency,
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const currencyFormatterWhole = new Intl.NumberFormat(siteConfig.locale, {
  style: "currency",
  currency: siteConfig.currency,
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/**
 * Format integer minor units (paise / cents) as a currency string.
 * `formatPrice(149900)` → "₹1,499.00"; pass `{ compact: true }` to drop `.00`.
 */
export function formatPrice(minorUnits: number, options: { compact?: boolean } = {}): string {
  const major = minorUnits / 100;
  if (options.compact && Number.isInteger(major)) {
    return currencyFormatterWhole.format(major);
  }
  return currencyFormatter.format(major);
}

/** Percentage saved between a compare-at price and the sale price (0 if not discounted). */
export function discountPercentage(compareAt: number | null | undefined, price: number): number {
  if (!compareAt || compareAt <= price) return 0;
  return Math.round(((compareAt - price) / compareAt) * 100);
}

// Pinned locale + time zone → identical output on the server and in the browser.
const dateFormatter = new Intl.DateTimeFormat(siteConfig.locale, {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: siteConfig.timeZone,
});

const dateTimeFormatter = new Intl.DateTimeFormat(siteConfig.locale, {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: siteConfig.timeZone,
});

type DateInput = Date | string | number;

function toDate(input: DateInput): Date {
  return input instanceof Date ? input : new Date(input);
}

/** "19 Oct 2026": hydration-safe. */
export function formatDate(input: DateInput): string {
  const date = toDate(input);
  return Number.isNaN(date.getTime()) ? "" : dateFormatter.format(date);
}

/** "19 Oct 2026, 12:03 pm": hydration-safe. */
export function formatDateTime(input: DateInput): string {
  const date = toDate(input);
  return Number.isNaN(date.getTime()) ? "" : dateTimeFormatter.format(date);
}

/** URL-safe slug: "Smoked Vanilla & Sea Salt!" → "smoked-vanilla-sea-salt". */
export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Absolute URL on this site (OpenGraph, JSON-LD, emails). */
export function absoluteUrl(path = "/"): string {
  const base = siteConfig.url.replace(/\/$/, "");
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Truncate text for meta descriptions / card blurbs without cutting mid-word. */
export function truncate(value: string, max: number): string {
  if (value.length <= max) return value;
  const cut = value.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}
