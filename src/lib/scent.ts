/**
 * Scent wheel families. Mirrors the `ScentFamily` enum in prisma/schema.prisma
 * (kept as plain constants so client components never import @prisma/client).
 */
export const SCENT_FAMILIES = ["WOODY", "FLORAL", "CITRUS", "WARM_SPICY"] as const;

export type ScentFamilyValue = (typeof SCENT_FAMILIES)[number];

export const SCENT_FAMILY_LABELS: Record<ScentFamilyValue, string> = {
  WOODY: "Woody",
  FLORAL: "Floral",
  CITRUS: "Citrus",
  WARM_SPICY: "Warm & Spicy",
};

/** Storefront copy for each family. Placeholder wording: replace with your own scents. */
export const SCENT_FAMILY_DETAILS: Record<
  ScentFamilyValue,
  { notes: string; blurb: string; swatch: string }
> = {
  WOODY: {
    notes: "Cedar, sandalwood, smoked vanilla",
    blurb: "Dry, resinous and grounding.",
    swatch: "#8B5E3C",
  },
  FLORAL: {
    notes: "Jasmine, peony, soft musk",
    blurb: "Light, powdery and clean.",
    swatch: "#D9A3A0",
  },
  CITRUS: {
    notes: "Bergamot, blood orange, vetiver",
    blurb: "Bright and quick to fill a room.",
    swatch: "#E2B94B",
  },
  WARM_SPICY: {
    notes: "Cardamom, amber resin, clove",
    blurb: "Deep, sweet and slow to fade.",
    swatch: "#B5532F",
  },
};

/** One-line description shown in menus and on the landing page's scent tiles. */
export const SCENT_FAMILY_DESCRIPTIONS: Record<ScentFamilyValue, string> = {
  WOODY: "Cedar, sandalwood and smoke",
  FLORAL: "Jasmine, rose and soft petals",
  CITRUS: "Bergamot, peel and green zest",
  WARM_SPICY: "Amber, cardamom and vanilla",
};

/** URL-friendly keys for `?scent=woody` filters. */
export const SCENT_FAMILY_SLUGS: Record<ScentFamilyValue, string> = {
  WOODY: "woody",
  FLORAL: "floral",
  CITRUS: "citrus",
  WARM_SPICY: "warm-spicy",
};

export function scentFamilyFromSlug(slug: string): ScentFamilyValue | undefined {
  return SCENT_FAMILIES.find((family) => SCENT_FAMILY_SLUGS[family] === slug);
}
