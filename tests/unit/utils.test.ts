import { describe, expect, it } from "vitest";

import { absoluteUrl, cn, discountPercentage, formatDate, formatDateTime, formatPrice, slugify, truncate } from "@/lib/utils";

describe("formatPrice", () => {
  it("formats paise as rupees with Indian digit grouping", () => {
    expect(formatPrice(149900)).toBe("₹1,499.00");
    expect(formatPrice(10000000)).toBe("₹1,00,000.00"); // lakh grouping
    expect(formatPrice(5)).toBe("₹0.05");
    expect(formatPrice(0)).toBe("₹0.00");
  });

  it("drops .00 in compact mode, but keeps real paise", () => {
    expect(formatPrice(149900, { compact: true })).toBe("₹1,499");
    expect(formatPrice(149950, { compact: true })).toBe("₹1,499.50");
  });
});

describe("discountPercentage", () => {
  it("is the rounded percentage saved, and 0 when there is no real discount", () => {
    expect(discountPercentage(20000, 15000)).toBe(25);
    expect(discountPercentage(30000, 20000)).toBe(33);
    expect(discountPercentage(null, 15000)).toBe(0);
    expect(discountPercentage(undefined, 15000)).toBe(0);
    expect(discountPercentage(15000, 15000)).toBe(0);
    expect(discountPercentage(10000, 15000)).toBe(0);
  });
});

describe("dates are always shown in India time (identical on server and browser)", () => {
  it("formats a UTC evening as the next day in IST", () => {
    expect(formatDate("2026-10-19T20:00:00Z")).toBe("20 Oct 2026");
    expect(formatDate(new Date("2026-10-19T08:00:00Z"))).toBe("19 Oct 2026");
  });

  it("formats date and time in a 12-hour clock", () => {
    expect(formatDateTime("2026-10-19T06:33:00Z")).toMatch(/^19 Oct 2026, 12:03\s?pm$/i);
  });

  it("returns an empty string for an invalid date", () => {
    expect(formatDate("not a date")).toBe("");
    expect(formatDateTime(Number.NaN)).toBe("");
  });
});

describe("slugify", () => {
  it.each([
    ["Smoked Vanilla & Sea Salt!", "smoked-vanilla-and-sea-salt"],
    ["  White   Oudh  ", "white-oudh"],
    ["Café Crème", "cafe-creme"],
    ["---", ""],
    ["Rose/Oudh 50ml", "rose-oudh-50ml"],
  ])("turns %j into %j", (input, expected) => {
    expect(slugify(input)).toBe(expected);
  });
});

describe("truncate", () => {
  it("leaves short text alone", () => {
    expect(truncate("short", 10)).toBe("short");
  });

  it("cuts at a word boundary and adds an ellipsis, never exceeding the limit", () => {
    const result = truncate("Hand-poured soy candles in clear glass jars", 25);
    expect(result.endsWith("…")).toBe(true);
    expect(result.length).toBeLessThan(26);
    expect(result).toBe("Hand-poured soy candles…");
  });

  it("hard-cuts a single very long word", () => {
    expect(truncate("x".repeat(100), 10)).toBe(`${"x".repeat(9)}…`);
  });
});

describe("absoluteUrl", () => {
  it("joins the site URL and a path, with or without a leading slash", () => {
    expect(absoluteUrl("/shop")).toMatch(/\/shop$/);
    expect(absoluteUrl("shop")).toBe(absoluteUrl("/shop"));
    expect(absoluteUrl()).toBe(absoluteUrl("/"));
    expect(absoluteUrl("/shop")).not.toMatch(/\/\/shop$/);
  });
});

describe("cn", () => {
  it("merges class names and lets the later Tailwind class win", () => {
    expect(cn("px-2", "px-4")).toBe("px-4");
    expect(cn("text-sm", false && "hidden", undefined, "font-medium")).toBe("text-sm font-medium");
    expect(cn("hidden", "sm:inline-flex")).toBe("hidden sm:inline-flex");
  });
});
