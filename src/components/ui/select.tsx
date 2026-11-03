import * as React from "react";
import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

export type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement>;

/** Native select with the store's styling: keeps mobile pickers and full keyboard support. */
const Select = React.forwardRef<HTMLSelectElement, SelectProps>(({ className, children, ...props }, ref) => (
  <div className="relative">
    <select
      ref={ref}
      className={cn(
        "h-11 w-full appearance-none border border-candle-border bg-candle-canvas pl-4 pr-10 text-sm text-candle-primary transition-colors",
        "hover:border-candle-muted/50 focus-visible:border-candle-primary disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-destructive",
        className,
      )}
      {...props}
    >
      {children}
    </select>
    <ChevronDown className="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-candle-muted" strokeWidth={1.5} aria-hidden="true" />
  </div>
));
Select.displayName = "Select";

export { Select };
