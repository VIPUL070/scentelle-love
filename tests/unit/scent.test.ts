import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { scentLinks } from "@/lib/navigation";
import {
  SCENT_FAMILIES,
  SCENT_FAMILY_DESCRIPTIONS,
  SCENT_FAMILY_DETAILS,
  SCENT_FAMILY_LABELS,
  SCENT_FAMILY_SLUGS,
  scentFamilyFromSlug,
} from "@/lib/scent";

describe("scent families", () => {
  it("has labels, descriptions, details and slugs for every family", () => {
    for (const family of SCENT_FAMILIES) {
      expect(SCENT_FAMILY_LABELS[family]).toBeTruthy();
      expect(SCENT_FAMILY_DESCRIPTIONS[family]).toBeTruthy();
      expect(SCENT_FAMILY_DETAILS[family].swatch).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(SCENT_FAMILY_SLUGS[family]).toMatch(/^[a-z]+(?:-[a-z]+)*$/);
    }
  });

  it("uses unique slugs and labels", () => {
    expect(new Set(Object.values(SCENT_FAMILY_SLUGS)).size).toBe(SCENT_FAMILIES.length);
    expect(new Set(Object.values(SCENT_FAMILY_LABELS)).size).toBe(SCENT_FAMILIES.length);
  });

  it("maps every slug back to its family, and an unknown slug to nothing", () => {
    for (const family of SCENT_FAMILIES) {
      expect(scentFamilyFromSlug(SCENT_FAMILY_SLUGS[family])).toBe(family);
    }
    expect(scentFamilyFromSlug("citrus")).toBeUndefined();
    expect(scentFamilyFromSlug("")).toBeUndefined();
  });

  it("stays in sync with the ScentFamily enum in prisma/schema.prisma", () => {
    const schema = readFileSync(path.join(process.cwd(), "prisma", "schema.prisma"), "utf8");
    const block = /enum ScentFamily \{([^}]*)\}/.exec(schema)?.[1] ?? "";
    const inSchema = block
      .split("\n")
      .map((line) => line.replace(/\/\/.*$/, "").trim())
      .filter(Boolean);
    expect([...inSchema].sort()).toEqual([...SCENT_FAMILIES].sort());
  });

  it("offers one navigation link per family, pointing at the matching shop filter", () => {
    expect(scentLinks).toHaveLength(SCENT_FAMILIES.length);
    for (const family of SCENT_FAMILIES) {
      expect(scentLinks.some((link) => link.href === `/shop?scent=${SCENT_FAMILY_SLUGS[family]}`)).toBe(true);
    }
  });
});
