import { Star } from "lucide-react";

import { cn } from "@/lib/utils";

interface StarRatingProps {
  /** 0–5, fractions allowed (4.5 renders a half star). */
  rating: number;
  /** Review count, shown in brackets when `showCount` is set. */
  count?: number;
  showCount?: boolean;
  className?: string;
  starClassName?: string;
}

/** Amber star row with partial fill. Announces itself as one image to assistive tech. */
export function StarRating({ rating, count, showCount = false, className, starClassName }: StarRatingProps) {
  const safe = Math.min(5, Math.max(0, rating));
  const label =
    count !== undefined
      ? `Rated ${safe.toFixed(1)} out of 5 from ${count} ${count === 1 ? "review" : "reviews"}`
      : `Rated ${safe.toFixed(1)} out of 5`;

  return (
    <span role="img" aria-label={label} className={cn("inline-flex items-center gap-1.5", className)}>
      <span className="inline-flex gap-0.5" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((index) => {
          const fill = Math.min(1, Math.max(0, safe - index));
          return (
            <span key={index} className={cn("relative inline-block size-3.5", starClassName)}>
              <Star className="absolute inset-0 size-full fill-candle-border text-candle-border" strokeWidth={1} />
              <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
                {/* Fixed-size star inside a width-clipped wrapper → a true partial fill, not a squashed star */}
                <Star className="size-3.5 max-w-none shrink-0 fill-candle-accent text-candle-accent" strokeWidth={1} />
              </span>
            </span>
          );
        })}
      </span>
      {showCount && count !== undefined && (
        <span className="text-xs text-candle-muted" aria-hidden="true">
          ({count})
        </span>
      )}
    </span>
  );
}
