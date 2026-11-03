import * as React from "react";

import { cn } from "@/lib/utils";

/** Warm shimmer placeholder (`.skeleton` is defined in globals.css). */
function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div aria-hidden="true" className={cn("skeleton", className)} {...props} />;
}

export { Skeleton };
