import type { ScentFamilyValue } from "@/lib/scent";

/**
 * Home-page photos. Put the image files in `public/` and write their paths here.
 * While a value is `null`, the home page shows its built-in artwork instead (a drawn candle for the hero,
 * a colour gradient for a scent tile), so the site never shows a broken image.
 *
 *   hero:   "/brand/hero.jpg"      portrait 4:5, about 1200 x 1500 px
 *   scents: "/scents/woody.jpg"    portrait 3:4, about 900 x 1200 px
 */
export interface SiteImages {
  hero: string | null;
  /** Header logo (transparent PNG or SVG). null = show the shop name as text. */
  logo: string | null;
  /** Optional version for dark backgrounds (footer, dark mode). Falls back to `logo`. */
  logoLight: string | null;
  scents: Record<ScentFamilyValue, string | null>;
}

export const siteImages: SiteImages = {
  hero: null,
  logo: "/brand/logo.png",
  logoLight: null,
  scents: {
    WOODY: "/scents/woody.jpg",
    FLORAL: "/scents/floral.jpg",
    FRESH: "/scents/fresh.jpg",
    SWEET_FRUITY: "/scents/sweet-fruity.jpg",
  },
};
