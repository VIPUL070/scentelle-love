import { siteConfig } from "@/lib/config";
import {
  SCENT_FAMILIES,
  SCENT_FAMILY_DESCRIPTIONS,
  SCENT_FAMILY_LABELS,
  SCENT_FAMILY_SLUGS,
} from "@/lib/scent";

export interface NavLink {
  label: string;
  href: string;
}

export interface ScentNavLink extends NavLink {
  description: string;
}

/** The four scent-wheel entries; the catalog reads `?scent=` in Phase 4. */
export const scentLinks: readonly ScentNavLink[] = SCENT_FAMILIES.map((family) => ({
  label: SCENT_FAMILY_LABELS[family],
  href: `/shop?scent=${SCENT_FAMILY_SLUGS[family]}`,
  description: SCENT_FAMILY_DESCRIPTIONS[family],
}));

/** Primary navigation. The "Scents" dropdown sits between `shop` and the rest. */
export const primaryNav = {
  shop: { label: "Shop", href: "/shop" },
  rest: [
    { label: "Candle care", href: "/candle-care" },
    { label: "Our story", href: "/#story" },
  ],
} as const satisfies { shop: NavLink; rest: readonly NavLink[] };

export const footerGroups: readonly { title: string; links: readonly NavLink[] }[] = [
  {
    title: "Shop",
    links: [{ label: "All candles", href: "/shop" }, ...scentLinks.map(({ label, href }) => ({ label, href }))],
  },
  {
    title: "Help",
    links: [
      { label: "Candle care", href: "/candle-care" },
      { label: "My account", href: "/account" },
      { label: "Cart", href: "/cart" },
      { label: "Contact us", href: "/contact" },
    ],
  },
  {
    title: "Policies",
    links: [
      { label: "Shipping", href: "/shipping-policy" },
      { label: "Returns and refunds", href: "/refund-policy" },
      { label: "Privacy", href: "/privacy-policy" },
      { label: "Terms", href: "/terms" },
    ],
  },
];
