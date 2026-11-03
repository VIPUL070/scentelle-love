"use client";

import { useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Flame } from "lucide-react";

import { cn } from "@/lib/utils";

type LayerKey = "top" | "heart" | "base";

interface ScentPyramidProps {
  topNotes: readonly string[];
  heartNotes: readonly string[];
  baseNotes: readonly string[];
  className?: string;
}

const LAYERS: readonly {
  key: LayerKey;
  tab: string;
  title: string;
  role: string;
  blurb: string;
  /** Triangle slice: the pyramid apex is at the top-centre, widening by a third per layer. */
  clip: string;
  tone: string;
}[] = [
  {
    key: "top",
    tab: "Top",
    title: "Top notes",
    role: "First impression",
    blurb: "What you notice first as the candle begins to burn. Bright, light and quick to greet you.",
    clip: "polygon(50% 0%, 66.667% 100%, 33.333% 100%)",
    tone: "bg-candle-surface",
  },
  {
    key: "heart",
    tab: "Heart",
    title: "Heart notes",
    role: "Burn personality",
    blurb: "The character of the candle once the wax has melted and the scent settles into the room.",
    clip: "polygon(33.333% 0%, 66.667% 0%, 83.333% 100%, 16.667% 100%)",
    tone: "bg-candle-surface-hover",
  },
  {
    key: "base",
    tab: "Base",
    title: "Base notes",
    role: "Lingering trail",
    blurb: "The deep, slow notes that stay in the air long after the flame is out.",
    clip: "polygon(16.667% 0%, 83.333% 0%, 100% 100%, 0% 100%)",
    tone: "bg-candle-border",
  },
];

/**
 * Interactive olfactory breakdown: a three-tier pyramid (top, heart, base). Pick a tier to see its
 * notes. Works as a vertical tablist: arrow keys / Home / End move between tiers, and hovering
 * with a mouse previews a tier.
 */
export function ScentPyramid({ topNotes, heartNotes, baseNotes, className }: ScentPyramidProps) {
  const [active, setActive] = useState<LayerKey>("top");
  const reduceMotion = useReducedMotion();
  const baseId = useId();
  const tabRefs = useRef<Partial<Record<LayerKey, HTMLButtonElement | null>>>({});

  const notes: Record<LayerKey, readonly string[]> = { top: topNotes, heart: heartNotes, base: baseNotes };

  // Nothing to show for products without a scent pyramid (accessories, gift cards…).
  if (topNotes.length + heartNotes.length + baseNotes.length === 0) return null;

  const activeLayer = LAYERS.find((layer) => layer.key === active) ?? LAYERS[0]!;
  const activeNotes = notes[activeLayer.key];

  function focusLayer(index: number) {
    const target = LAYERS[(index + LAYERS.length) % LAYERS.length]!;
    setActive(target.key);
    tabRefs.current[target.key]?.focus();
  }

  function handleKeyDown(event: React.KeyboardEvent, index: number) {
    switch (event.key) {
      case "ArrowDown":
      case "ArrowRight":
        event.preventDefault();
        focusLayer(index + 1);
        break;
      case "ArrowUp":
      case "ArrowLeft":
        event.preventDefault();
        focusLayer(index - 1);
        break;
      case "Home":
        event.preventDefault();
        focusLayer(0);
        break;
      case "End":
        event.preventDefault();
        focusLayer(LAYERS.length - 1);
        break;
    }
  }

  return (
    <section aria-label="Scent profile" className={cn("grid items-center gap-8 md:grid-cols-[18rem_1fr] md:gap-14", className)}>
      {/* The pyramid */}
      <div className="mx-auto w-full max-w-[18rem]">
        <Flame
          className="mx-auto mb-1 size-5 animate-flicker fill-candle-accent/40 text-candle-accent"
          strokeWidth={1.25}
          aria-hidden="true"
        />
        <div role="tablist" aria-label="Scent layers" aria-orientation="vertical" className="flex flex-col gap-1">
          {LAYERS.map((layer, index) => {
            const selected = layer.key === active;
            return (
              <button
                key={layer.key}
                ref={(node) => {
                  tabRefs.current[layer.key] = node;
                }}
                type="button"
                role="tab"
                id={`${baseId}-tab-${layer.key}`}
                aria-selected={selected}
                aria-controls={`${baseId}-panel`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActive(layer.key)}
                onPointerEnter={(event) => {
                  if (event.pointerType === "mouse") setActive(layer.key);
                }}
                onKeyDown={(event) => handleKeyDown(event, index)}
                // The clip-path would cut off a normal focus ring, so focus is shown on the shape itself (see below).
                className="group relative h-[4.25rem] w-full focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0"
              >
                <span
                  style={{ clipPath: layer.clip }}
                  className={cn(
                    "absolute inset-0 flex items-center justify-center transition-colors duration-300 ease-luxe",
                    selected ? "bg-candle-primary text-candle-canvas" : cn(layer.tone, "text-candle-primary group-hover:bg-candle-accent/40"),
                    "group-focus-visible:bg-candle-accent group-focus-visible:text-candle-primary",
                  )}
                >
                  <span className="font-display text-lg font-medium leading-none">{layer.tab}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* The notes for the chosen layer */}
      <div
        role="tabpanel"
        id={`${baseId}-panel`}
        aria-labelledby={`${baseId}-tab-${activeLayer.key}`}
        aria-live="polite"
        className="min-h-[13rem]"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeLayer.key}
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="text-sm text-candle-muted">{activeLayer.role}</p>
            <h3 className="mt-1 font-display text-3xl font-medium leading-tight sm:text-4xl">{activeLayer.title}</h3>
            <p className="mt-3 max-w-md text-[0.9375rem] leading-relaxed text-candle-muted">{activeLayer.blurb}</p>

            {activeNotes.length > 0 ? (
              <ul className="mt-6 flex flex-wrap gap-2">
                {activeNotes.map((note) => (
                  <li
                    key={note}
                    className="border border-candle-border bg-candle-canvas px-4 py-2 font-display text-lg leading-none"
                  >
                    {note}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-6 text-sm italic text-candle-muted">No notes listed for this layer.</p>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
