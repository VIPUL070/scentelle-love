"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCatalogParams } from "@/hooks/use-catalog-params";
import { activeFilterCount } from "@/lib/catalog";
import type { CatalogFacets } from "@/lib/queries/products";
import { SCENT_FAMILIES, SCENT_FAMILY_LABELS } from "@/lib/scent";
import { cn } from "@/lib/utils";

interface FilterPanelProps {
  facets: Pick<CatalogFacets, "waxTypes" | "categories" | "priceMinInCents" | "priceMaxInCents">;
  /** Keeps element ids unique when the panel is mounted twice (desktop sidebar + mobile sheet). */
  idPrefix: string;
  className?: string;
}

function toggle<T>(list: readonly T[], item: T): T[] {
  return list.includes(item) ? list.filter((existing) => existing !== item) : [...list, item];
}

const groupTitle = "font-display text-xl font-medium";

export function FilterPanel({ facets, idPrefix, className }: FilterPanelProps) {
  const { filters, update, clearAll } = useCatalogParams();
  const activeCount = activeFilterCount(filters);

  // Price fields are edited freely and applied on blur / Enter (not on every keystroke).
  const urlMin = filters.minPriceInCents === null ? "" : String(filters.minPriceInCents / 100);
  const urlMax = filters.maxPriceInCents === null ? "" : String(filters.maxPriceInCents / 100);
  const [minInput, setMinInput] = useState(urlMin);
  const [maxInput, setMaxInput] = useState(urlMax);

  useEffect(() => setMinInput(urlMin), [urlMin]);
  useEffect(() => setMaxInput(urlMax), [urlMax]);

  function applyPrice() {
    const parse = (value: string): number | null | undefined => {
      if (value.trim() === "") return null;
      const rupees = Number(value);
      return Number.isFinite(rupees) && rupees >= 0 ? Math.round(rupees * 100) : undefined;
    };
    const min = parse(minInput);
    const max = parse(maxInput);
    if (min === undefined || max === undefined) {
      // Not a usable number: put the fields back to what the URL says.
      setMinInput(urlMin);
      setMaxInput(urlMax);
      return;
    }
    if (min !== filters.minPriceInCents || max !== filters.maxPriceInCents) {
      update({ minPriceInCents: min, maxPriceInCents: max });
    }
  }

  const priceHint = (paise: number) => (paise > 0 ? String(Math.round(paise / 100)) : undefined);

  return (
    <div className={cn("space-y-8", className)}>
      {facets.categories.length > 1 && (
        <fieldset>
          <legend className={groupTitle}>Category</legend>
          <div className="mt-3 flex flex-col">
            {[{ slug: null, name: "All", count: null }, ...facets.categories].map((category) => {
              const selected = filters.category === category.slug;
              return (
                <button
                  key={category.slug ?? "all"}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => update({ category: category.slug })}
                  className={cn(
                    "flex min-h-touch items-center justify-between text-left text-[0.9375rem] transition-colors hover:text-candle-accent-hover",
                    selected ? "font-medium text-candle-primary" : "text-candle-muted",
                  )}
                >
                  <span>{category.name}</span>
                  {category.count !== null && <span className="text-xs">{category.count}</span>}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      <fieldset>
        <legend className={groupTitle}>Scent</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {SCENT_FAMILIES.map((family) => {
            const selected = filters.scents.includes(family);
            return (
              <button
                key={family}
                type="button"
                aria-pressed={selected}
                onClick={() => update({ scents: toggle(filters.scents, family) })}
                className={cn(
                  "inline-flex min-h-touch items-center border px-4 text-sm transition-colors",
                  selected
                    ? "border-candle-primary bg-candle-primary text-candle-canvas"
                    : "border-candle-border hover:border-candle-primary",
                )}
              >
                {SCENT_FAMILY_LABELS[family]}
              </button>
            );
          })}
        </div>
      </fieldset>

      {facets.waxTypes.length > 1 && (
        <fieldset>
          <legend className={groupTitle}>Wax</legend>
          <div className="mt-3 flex flex-col">
            {facets.waxTypes.map((wax, index) => {
              const id = `${idPrefix}-wax-${index}`;
              return (
                <label key={wax} htmlFor={id} className="flex min-h-touch cursor-pointer items-center gap-3 text-[0.9375rem]">
                  <input
                    id={id}
                    type="checkbox"
                    checked={filters.waxes.includes(wax)}
                    onChange={() => update({ waxes: toggle(filters.waxes, wax) })}
                    className="size-4 accent-candle-primary"
                  />
                  {wax}
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      {facets.priceMaxInCents > 0 && (
        <fieldset>
          <legend className={groupTitle}>Price</legend>
          <div className="mt-3 flex items-center gap-2">
            <div className="flex-1">
              <label htmlFor={`${idPrefix}-min`} className="sr-only">
                Minimum price in rupees
              </label>
              <Input
                id={`${idPrefix}-min`}
                type="number"
                inputMode="numeric"
                min={0}
                placeholder={priceHint(facets.priceMinInCents) ? `₹${priceHint(facets.priceMinInCents)}` : "Min"}
                value={minInput}
                onChange={(event) => setMinInput(event.target.value)}
                onBlur={applyPrice}
                onKeyDown={(event) => event.key === "Enter" && applyPrice()}
              />
            </div>
            <span aria-hidden="true" className="text-candle-muted">
              to
            </span>
            <div className="flex-1">
              <label htmlFor={`${idPrefix}-max`} className="sr-only">
                Maximum price in rupees
              </label>
              <Input
                id={`${idPrefix}-max`}
                type="number"
                inputMode="numeric"
                min={0}
                placeholder={priceHint(facets.priceMaxInCents) ? `₹${priceHint(facets.priceMaxInCents)}` : "Max"}
                value={maxInput}
                onChange={(event) => setMaxInput(event.target.value)}
                onBlur={applyPrice}
                onKeyDown={(event) => event.key === "Enter" && applyPrice()}
              />
            </div>
          </div>
        </fieldset>
      )}

      <label htmlFor={`${idPrefix}-instock`} className="flex min-h-touch cursor-pointer items-center gap-3 text-[0.9375rem]">
        <input
          id={`${idPrefix}-instock`}
          type="checkbox"
          checked={filters.inStock}
          onChange={(event) => update({ inStock: event.target.checked })}
          className="size-4 accent-candle-primary"
        />
        In stock only
      </label>

      {activeCount > 0 && (
        <Button variant="outline" size="sm" fullWidth onClick={clearAll}>
          Clear filters ({activeCount})
        </Button>
      )}
    </div>
  );
}
