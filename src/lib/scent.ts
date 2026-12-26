/**
 * Scent wheel families. Mirrors the `ScentFamily` enum in prisma/schema.prisma
 * (kept as plain constants so client components never import @prisma/client).
 */
export const SCENT_FAMILIES = ["WOODY", "FLORAL", "FRESH", "SWEET_FRUITY"] as const;

export type ScentFamilyValue = (typeof SCENT_FAMILIES)[number];

export const SCENT_FAMILY_LABELS: Record<ScentFamilyValue, string> = {
  WOODY: "Woody",
  FLORAL: "Floral",
  FRESH: "Fresh & Aquatic",
  SWEET_FRUITY: "Sweet & Fruity",
};

/** Storefront copy for each family. */
export const SCENT_FAMILY_DETAILS: Record<
  ScentFamilyValue,
  { notes: string; blurb: string; swatch: string }
> = {
  WOODY: {
    notes: "White oudh, rose oudh, sandalwood",
    blurb: "Warm, elegant and long-lasting.",
    swatch: "#8B5E3C",
  },
  FLORAL: {
    notes: "Rose, soft florals, musk",
    blurb: "Soft, romantic and enchanting.",
    swatch: "#D9A3A0",
  },
  FRESH: {
    notes: "Oceanic notes, crisp florals, soft musk",
    blurb: "Clean, aquatic and uplifting.",
    swatch: "#8FB7C6",
  },
  SWEET_FRUITY: {
    notes: "Ripe berries, creamy strawberry",
    blurb: "Playful, juicy and dessert-like.",
    swatch: "#C9667A",
  },
};

/** One-line description shown in menus and on the landing page's scent tiles. */
export const SCENT_FAMILY_DESCRIPTIONS: Record<ScentFamilyValue, string> = {
  WOODY: "White oudh, rose oudh and sandalwood",
  FLORAL: "Rose, soft florals and musk",
  FRESH: "Fountain blue: oceanic and crisp",
  SWEET_FRUITY: "Berry bliss and strawberry swirl",
};

/** URL-friendly keys for `?scent=woody` filters. */
export const SCENT_FAMILY_SLUGS: Record<ScentFamilyValue, string> = {
  WOODY: "woody",
  FLORAL: "floral",
  FRESH: "fresh",
  SWEET_FRUITY: "sweet-fruity",
};

export function scentFamilyFromSlug(slug: string): ScentFamilyValue | undefined {
  return SCENT_FAMILIES.find((family) => SCENT_FAMILY_SLUGS[family] === slug);
}
