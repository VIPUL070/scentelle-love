import * as React from "react";
import Link from "next/link";

import { siteConfig } from "@/lib/config";
import { cn } from "@/lib/utils";

interface LogoProps extends Omit<React.ComponentPropsWithoutRef<typeof Link>, "href" | "children"> {
  /** `light` is for dark (night) backgrounds. */
  tone?: "dark" | "light";
  /** Hide the small descriptor line under the wordmark. */
  compact?: boolean;
}

/**
 * Text wordmark: letterspaced serif capitals with a small descriptor, as on the Askka reference.
 * Forwards its ref and props so it can sit inside `<SheetClose asChild>` and similar wrappers.
 */
export const Logo = React.forwardRef<HTMLAnchorElement, LogoProps>(
  ({ className, tone = "dark", compact = false, ...props }, ref) => (
    <Link
      ref={ref}
      href="/"
      aria-label={`${siteConfig.name}: home`}
      className={cn(
        "inline-flex flex-col items-center leading-none",
        tone === "light" ? "text-candle-canvas" : "text-candle-primary",
        className,
      )}
      {...props}
    >
      <span className="font-display text-[1.375rem] font-semibold uppercase tracking-[0.32em] sm:text-[1.625rem]">
        {siteConfig.name}
      </span>
      {!compact && (
        <span
          className={cn(
            "mt-1.5 text-[0.5625rem] font-medium uppercase tracking-[0.34em]",
            tone === "light" ? "text-candle-canvas/60" : "text-candle-muted",
          )}
        >
          Hand-poured candles
        </span>
      )}
    </Link>
  ),
);
Logo.displayName = "Logo";
