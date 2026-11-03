import * as React from "react";

import { cn } from "@/lib/utils";

/** 44×44 icon-only button used in the header. Always pass an `aria-label`. */
export const IconButton = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement>>(
  ({ className, type = "button", ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(
        "relative inline-flex size-11 shrink-0 items-center justify-center text-candle-primary transition-colors duration-200 hover:text-candle-accent-hover",
        className,
      )}
      {...props}
    />
  ),
);
IconButton.displayName = "IconButton";

/** Shared class for `<Link>`s that should look like an `IconButton`. */
export const iconButtonClass =
  "relative inline-flex size-11 shrink-0 items-center justify-center text-candle-primary transition-colors duration-200 hover:text-candle-accent-hover";
