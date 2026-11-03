"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * Subscribe to a CSS media query.
 *
 * Hydration-safe: on the server and during hydration it returns `false`, then React
 * re-renders with the real value: no mismatch warning. Prefer pure-CSS (`sm:` / `lg:`)
 * for layout; use this only when *behaviour* differs by breakpoint (e.g. cart opens as a
 * bottom sheet on mobile vs a right-hand drawer on desktop).
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    [query],
  );

  const getSnapshot = useCallback(() => window.matchMedia(query).matches, [query]);

  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}

/** Matches the Tailwind breakpoints in tailwind.config.ts (sm = 640px, lg = 1024px). */
export const useIsMobile = () => useMediaQuery("(max-width: 639px)");
export const useIsTablet = () => useMediaQuery("(min-width: 640px) and (max-width: 1023px)");
export const useIsDesktop = () => useMediaQuery("(min-width: 1024px)");
export const usePrefersReducedMotion = () => useMediaQuery("(prefers-reduced-motion: reduce)");
