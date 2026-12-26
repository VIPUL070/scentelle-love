"use client";

import { useEffect } from "react";
import { Moon, Sun } from "lucide-react";

import { IconButton } from "@/components/store/icon-button";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "theme";

function applyTheme(dark: boolean) {
  const root = document.documentElement;
  root.classList.toggle("dark", dark);
  root.style.colorScheme = dark ? "dark" : "light";
}

/**
 * Light / dark switch. The icon is chosen with CSS (`dark:` variants), not React state, so the server
 * and browser always render the same HTML: no hydration mismatch and no icon flicker.
 * Until the visitor clicks it, the site follows their device setting, live.
 */
interface ThemeToggleProps {
  className?: string;
  /** Full-width row with a text label, for the mobile menu. */
  showLabel?: boolean;
}

export function ThemeToggle({ className, showLabel = false }: ThemeToggleProps) {
  useEffect(() => {
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = (event: MediaQueryListEvent) => {
      try {
        if (localStorage.getItem(STORAGE_KEY)) return; // an explicit choice wins over the device
      } catch {
        // storage blocked: keep following the device
      }
      applyTheme(event.matches);
    };
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  function toggle() {
    const next = !document.documentElement.classList.contains("dark");
    applyTheme(next);
    try {
      localStorage.setItem(STORAGE_KEY, next ? "dark" : "light");
    } catch {
      // storage blocked: the choice still applies until the page is closed
    }
  }

  const icons = (
    <>
      <Sun className="hidden size-5 dark:block" strokeWidth={1.5} aria-hidden="true" />
      <Moon className="size-5 dark:hidden" strokeWidth={1.5} aria-hidden="true" />
    </>
  );

  if (showLabel) {
    return (
      <button
        type="button"
        onClick={toggle}
        className={cn("flex min-h-touch w-full items-center justify-between text-sm hover:text-candle-accent-hover", className)}
      >
        <span>Light / dark mode</span>
        {icons}
      </button>
    );
  }

  return (
    <IconButton aria-label="Toggle dark mode" onClick={toggle} className={className}>
      {icons}
    </IconButton>
  );
}
