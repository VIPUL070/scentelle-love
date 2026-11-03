"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { Flame } from "lucide-react";

import { cn } from "@/lib/utils";

interface ProductGalleryProps {
  images: readonly string[];
  title: string;
}

/** Mobile: swipeable scroll-snap strip with dots. Desktop (lg+): images laid out in a grid. */
export function ProductGallery({ images, title }: ProductGalleryProps) {
  const scroller = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);

  if (images.length === 0) {
    return (
      <div className="grid aspect-[4/5] place-items-center bg-candle-surface">
        <Flame className="size-12 text-candle-accent/60" strokeWidth={1} aria-hidden="true" />
      </div>
    );
  }

  function handleScroll() {
    const el = scroller.current;
    if (!el || el.clientWidth === 0) return;
    setActive(Math.round(el.scrollLeft / el.clientWidth));
  }

  function goTo(index: number) {
    const el = scroller.current;
    if (el) el.scrollTo({ left: index * el.clientWidth, behavior: "smooth" });
  }

  const oddCount = images.length % 2 === 1;

  return (
    <div>
      <ul
        ref={scroller}
        onScroll={handleScroll}
        aria-roledescription="carousel"
        aria-label={`${title} photos`}
        className="flex snap-x snap-mandatory overflow-x-auto scrollbar-none lg:grid lg:grid-cols-2 lg:gap-3 lg:overflow-visible"
      >
        {images.map((src, index) => (
          <li
            key={src}
            className={cn(
              "relative aspect-[4/5] w-full shrink-0 snap-center bg-candle-surface lg:w-auto",
              index === 0 && oddCount && images.length > 1 && "lg:col-span-2 lg:aspect-[8/7]",
            )}
          >
            <Image
              src={src}
              alt={`${title}, photo ${index + 1} of ${images.length}`}
              fill
              priority={index === 0}
              sizes="(min-width: 1024px) 40vw, 100vw"
              className="object-cover"
            />
          </li>
        ))}
      </ul>

      {images.length > 1 && (
        <div className="mt-1 flex justify-center lg:hidden" role="group" aria-label="Choose photo">
          {images.map((src, index) => (
            <button
              key={src}
              type="button"
              aria-label={`Show photo ${index + 1}`}
              aria-current={index === active}
              onClick={() => goTo(index)}
              className="group inline-flex h-11 w-7 items-center justify-center"
            >
              <span className={cn("size-1.5 rounded-full transition-colors", index === active ? "bg-candle-primary" : "bg-candle-border group-hover:bg-candle-muted")} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
