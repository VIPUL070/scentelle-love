import { describe, expect, it } from "vitest";

import { isListedAdminEmail, parseAdminEmails } from "@/lib/roles";

describe("parseAdminEmails", () => {
  it("splits on commas, spaces and semicolons and lower-cases", () => {
    expect([...parseAdminEmails("A@x.com, b@Y.com;c@z.com  d@w.com")].sort()).toEqual(["a@x.com", "b@y.com", "c@z.com", "d@w.com"]);
  });

  it("is empty for undefined, blank or separator-only input", () => {
    expect(parseAdminEmails(undefined).size).toBe(0);
    expect(parseAdminEmails("").size).toBe(0);
    expect(parseAdminEmails(" , ; ").size).toBe(0);
  });
});

describe("isListedAdminEmail", () => {
  const raw = "Owner@Shop.com, friend@shop.com";

  it("matches ignoring case and surrounding spaces", () => {
    expect(isListedAdminEmail("owner@shop.com", raw)).toBe(true);
    expect(isListedAdminEmail("  FRIEND@SHOP.COM ", raw)).toBe(true);
  });

  it("does not match a different or partial address, and nobody is admin with an empty list", () => {
    expect(isListedAdminEmail("owner@shop.co", raw)).toBe(false);
    expect(isListedAdminEmail("wner@shop.com", raw)).toBe(false);
    expect(isListedAdminEmail("owner@shop.com", undefined)).toBe(false);
    expect(isListedAdminEmail("owner@shop.com", "")).toBe(false);
  });
});
