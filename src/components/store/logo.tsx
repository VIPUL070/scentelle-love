import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { siteImages } from "@/lib/site-images";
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

            {siteImages.logo ? (
        <>
          <Image
            src={tone === "light" && siteImages.logoLight ? siteImages.logoLight : siteImages.logo}
            alt={siteConfig.name}
            width={600}
            height={180}
            priority
            className={cn("h-14 w-auto sm:h-18 lg:h-24", tone === "dark" && siteImages.logoLight && "dark:hidden")}
          />
          {tone === "dark" && siteImages.logoLight && (
            <Image
              src={siteImages.logoLight}
              alt=""
              aria-hidden
              width={600}
              height={180}
              className="h-14 w-auto sm:h-18 lg:h-24 dark:block"
            />
          )}
        </>
      ) : (
        <>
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
        </>
      )}

    </Link>
  ),
);
Logo.displayName = "Logo";