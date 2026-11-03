import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 px-2.5 py-1 font-sans text-[0.6875rem] font-medium uppercase leading-none tracking-caps",
  {
    variants: {
      variant: {
        default: "bg-candle-surface text-candle-primary",
        dark: "bg-candle-primary text-candle-canvas",
        /** Sale / low-stock tags (amber). */
        accent: "bg-candle-accent text-candle-primary",
        outline: "border border-candle-border text-candle-muted",
        muted: "bg-candle-canvas/90 text-candle-muted",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
