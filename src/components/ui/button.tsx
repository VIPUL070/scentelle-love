import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Square-cornered, letterspaced buttons: the black-rectangle CTA of the Askka reference,
 * recoloured to charcoal espresso. Every size keeps a ≥44px touch target on mobile.
 */
export const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap font-sans text-xs font-medium uppercase tracking-caps transition-colors duration-200 ease-luxe disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-candle-primary text-candle-canvas hover:bg-candle-primary/85",
        accent: "bg-candle-accent text-candle-primary hover:bg-candle-accent-hover hover:text-candle-canvas",
        outline:
          "border border-candle-primary bg-transparent text-candle-primary hover:bg-candle-primary hover:text-candle-canvas",
        /** For dark (night) sections. */
        invert: "bg-candle-canvas text-candle-primary hover:bg-candle-surface-hover",
        "outline-invert":
          "border border-candle-canvas/70 bg-transparent text-candle-canvas hover:bg-candle-canvas hover:text-candle-primary",
        ghost: "text-candle-primary hover:bg-candle-surface-hover",
        link: "h-auto min-h-0 justify-start p-0 text-sm normal-case tracking-normal underline-offset-4 hover:underline",
      },
      size: {
        default: "h-11 px-7",
        // 36px on ≥sm, but never below the 44px mobile tap target
        sm: "h-9 min-h-touch px-5 sm:min-h-0",
        lg: "h-14 px-10 text-[0.8125rem]",
        icon: "size-11",
      },
      fullWidth: { true: "w-full", false: "" },
    },
    defaultVariants: { variant: "primary", size: "default", fullWidth: false },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  /** Render the child element (e.g. a next/link `<Link>`) with button styling. */
  asChild?: boolean;
  /** Show a spinner and disable the button (ignored with `asChild`). Use for pending form submits. */
  loading?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, fullWidth, asChild = false, loading = false, type, children, disabled, ...props }, ref) => {
    const classes = cn(buttonVariants({ variant, size, fullWidth }), className);

    if (asChild) {
      return (
        <Slot ref={ref} className={classes} {...props}>
          {children}
        </Slot>
      );
    }

    return (
      <button
        ref={ref}
        // Default to type="button" so a Button inside a <form> never submits by accident.
        type={type ?? "button"}
        className={classes}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        {...props}
      >
        {loading && <Loader2 className="animate-spin" aria-hidden="true" />}
        {children}
      </button>
    );
  },
);
Button.displayName = "Button";

export { Button };
