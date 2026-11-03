import { siteConfig } from "@/lib/config";
import { formatPrice } from "@/lib/utils";

/** Thin night-coloured strip above the header: the shipping promise, nothing else. */
export function AnnouncementBar() {
  return (
    <div className="bg-candle-night px-4 py-2.5 text-center text-xs tracking-wide text-candle-canvas/90">
      Free shipping on orders over{" "}
      <span className="font-medium text-candle-accent">
        {formatPrice(siteConfig.freeShippingThresholdInCents, { compact: true })}
      </span>
    </div>
  );
}
