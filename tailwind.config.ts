import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";
import plugin from "tailwindcss/plugin";

/**
 * Colour tokens are stored as space-separated RGB channels in globals.css
 * (e.g. `--candle-canvas: 253 251 247`) and wrapped here so every token
 * supports Tailwind's opacity modifier: `bg-candle-canvas/90`, `border-candle-border/60`.
 */
const token = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config = {
  darkMode: ["class"],
  content: ["./src/**/*.{ts,tsx,mdx}"],
  theme: {
    container: {
      center: true,
      padding: { DEFAULT: "1rem", sm: "1.5rem", lg: "2rem" },
      screens: { "2xl": "1360px" },
    },
    extend: {
      colors: {
        // ── Candle brand palette ───────────────────────────────────────
        candle: {
          canvas: token("candle-canvas"), //          #FDFBF7  page background
          surface: token("candle-surface"), //        #F5EFEB  cards, tiles
          "surface-hover": token("candle-surface-hover"), // #EFE6DF
          border: token("candle-border"), //          #E8DFD8  dividers, inputs
          primary: token("candle-primary"), //        #2B2623  charcoal espresso (never #000)
          muted: token("candle-muted"), //            #786F66  secondary text
          accent: token("candle-accent"), //          #C49A6C  amber / honey
          "accent-hover": token("candle-accent-hover"), //   #A87E52
          night: token("candle-night"), //            #1C1917  dark editorial sections
        },

        // ── shadcn/ui semantic tokens, mapped onto the candle palette ──
        background: token("background"),
        foreground: token("foreground"),
        card: { DEFAULT: token("card"), foreground: token("card-foreground") },
        popover: { DEFAULT: token("popover"), foreground: token("popover-foreground") },
        primary: { DEFAULT: token("primary"), foreground: token("primary-foreground") },
        secondary: { DEFAULT: token("secondary"), foreground: token("secondary-foreground") },
        muted: { DEFAULT: token("muted"), foreground: token("muted-foreground") },
        accent: { DEFAULT: token("accent"), foreground: token("accent-foreground") },
        destructive: { DEFAULT: token("destructive"), foreground: token("destructive-foreground") },
        success: { DEFAULT: token("success"), foreground: token("success-foreground") },
        warning: { DEFAULT: token("warning"), foreground: token("warning-foreground") },
        border: token("border"),
        input: token("input"),
        ring: token("ring"),
      },

      fontFamily: {
        // Variables are injected by next/font in src/app/layout.tsx
        display: ["var(--font-display)", "Cormorant Garamond", "Georgia", "serif"],
        sans: ["var(--font-sans)", "Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },

      // Letterspaced small-caps labels: the signature of the reference storefronts
      letterSpacing: {
        eyebrow: "0.28em",
        caps: "0.18em",
      },

      fontSize: {
        // Fluid display sizes for hero / section headings
        "display-xl": ["clamp(3rem, 8vw, 6.5rem)", { lineHeight: "0.95", letterSpacing: "-0.01em" }],
        "display-lg": ["clamp(2.5rem, 5.5vw, 4.25rem)", { lineHeight: "1", letterSpacing: "-0.01em" }],
        "display-md": ["clamp(1.875rem, 3.5vw, 2.75rem)", { lineHeight: "1.1" }],
        eyebrow: ["0.6875rem", { lineHeight: "1rem", letterSpacing: "0.28em" }],
      },

      minHeight: { touch: "2.75rem" }, // 44px minimum tap target
      minWidth: { touch: "2.75rem" },

      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },

      boxShadow: {
        soft: "0 1px 2px rgb(43 38 35 / 0.04), 0 4px 16px rgb(43 38 35 / 0.05)",
        lift: "0 2px 4px rgb(43 38 35 / 0.04), 0 12px 32px rgb(43 38 35 / 0.10)",
        drawer: "-12px 0 48px rgb(43 38 35 / 0.14)",
        "drawer-bottom": "0 -12px 48px rgb(43 38 35 / 0.14)",
        glow: "0 0 32px rgb(196 154 108 / 0.35)",
      },

      transitionTimingFunction: {
        // Gentle, decelerating curve for drawers and hover states
        luxe: "cubic-bezier(0.22, 1, 0.36, 1)",
      },

      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "fade-up": {
          from: { opacity: "0", transform: "translateY(12px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        // Subtle flame flicker for brand accents / loaders
        flicker: {
          "0%, 100%": { opacity: "1", transform: "scale(1) rotate(-1deg)" },
          "25%": { opacity: "0.88", transform: "scale(0.97) rotate(1deg)" },
          "50%": { opacity: "0.96", transform: "scale(1.03) rotate(-0.5deg)" },
          "75%": { opacity: "0.9", transform: "scale(0.98) rotate(0.75deg)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.25s ease-out",
        "accordion-up": "accordion-up 0.25s ease-out",
        "fade-up": "fade-up 0.6s cubic-bezier(0.22, 1, 0.36, 1) both",
        "fade-in": "fade-in 0.4s ease-out both",
        shimmer: "shimmer 2.2s linear infinite",
        flicker: "flicker 3.2s ease-in-out infinite",
      },
    },
  },
  plugins: [
    animate,
    // Safe-area helpers for the sticky mobile buy bar and bottom-sheet cart (iOS notch / home bar)
    plugin(({ addUtilities }) => {
      addUtilities({
        ".pb-safe": { paddingBottom: "env(safe-area-inset-bottom)" },
        ".pt-safe": { paddingTop: "env(safe-area-inset-top)" },
        ".mb-safe": { marginBottom: "env(safe-area-inset-bottom)" },
        ".bottom-safe": { bottom: "env(safe-area-inset-bottom)" },
      });
    }),
  ],
} satisfies Config;

export default config;
