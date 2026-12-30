/**
 * Single source of truth for store-wide constants.
 * Money is always stored as integer minor units (paise / cents); see `formatPrice` in utils.ts.
 */
export const siteConfig = {
  name: process.env.NEXT_PUBLIC_STORE_NAME ?? "Scentelle Love",
  tagline: "Hand-poured candles, slow-burning rituals.",
  description:
    "Hand-poured soy wax candles in clear jars and sculpted shapes, in six signature fragrances.",
  url: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  locale: "en-IN",
  /** ISO 4217. Razorpay requires INR for domestic accounts; change for Stripe markets. */
  currency: "INR",
  /**
   * Fixed display time zone. Formatting dates in a pinned zone is what keeps server-rendered
   * and client-rendered markup identical (no hydration mismatches).
   */
  timeZone: "Asia/Kolkata",
  /** Cart subtotal (minor units) above which shipping is free: drives the shipping meter. */
  freeShippingThresholdInCents: 49900,
  /** Flat shipping fee (minor units) below the threshold. */
  flatShippingInCents: 9900,
  /** Variants with fewer units than this get the amber "Only N left" tag. */
  lowStockThreshold: 5,
  /** Max units of a single variant per cart line / order line. */
  maxQuantityPerLine: 10,
  orderNumberPrefix: "CNDL",
  /** Minutes stock is held for an unpaid order. Must exceed 30: Stripe rejects sessions that expire sooner. */
  reservationMinutes: 35,
  /** Shown in the footer and used for order-help links. Set NEXT_PUBLIC_SUPPORT_EMAIL in .env.local. */
  contactEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? "hello@example.com",
  /** Same inbox: kept as a second name for emails and order pages. */
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? "hello@example.com",
  /**
   * Business facts quoted on the policy pages. These are YOUR terms: change them to match how you actually
   * operate before going live (payment providers review these pages).
   */
  policies: {
    legalName: process.env.NEXT_PUBLIC_LEGAL_NAME ?? "Scentelle Love",
    /** Registered / dispatch address. Leave empty to omit it from the Contact page. */
    businessAddress: process.env.NEXT_PUBLIC_BUSINESS_ADDRESS ?? "918/39 lajpat nagar, Ambala city, Haryana 134003, India",
    dispatchWindow: "within 3 business days",
    deliveryWindow: "3 to 7 business days",
    /** Days after delivery within which a damaged, defective or wrong item can be reported. */
    claimWindowDays: 7,
    refundWindow: "5 to 7 business days",
    lastUpdated: "24 October 2026",
  },
  social: {
    instagram: "https://www.instagram.com/scentelle.love?lqvp=N3FqOWg2dzB3b2gw",
    pinterest: "https://pinterest.com/",
  },
} as const;

export type SiteConfig = typeof siteConfig;
