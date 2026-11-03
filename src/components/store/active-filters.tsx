import Link from "next/link";
import { X } from "lucide-react";

import { EMPTY_FILTERS, catalogHref, hasActiveFilters, type CatalogFilters } from "@/lib/catalog";
import { SCENT_FAMILY_LABELS } from "@/lib/scent";
import { formatPrice } from "@/lib/utils";

interface ActiveFiltersProps {
  filters: CatalogFilters;
  categoryName: string | null;
}

interface Chip {
  key: string;
  label: string;
  href: string;
}

function priceLabel(min: number | null, max: number | null): string {
  if (min !== null && max !== null) return `${formatPrice(min, { compact: true })} – ${formatPrice(max, { compact: true })}`;
  if (min !== null) return `From ${formatPrice(min, { compact: true })}`;
  return `Up to ${formatPrice(max ?? 0, { compact: true })}`;
}

/** What's currently narrowing the list, each removable with one tap. Plain links: works without JS. */
export function ActiveFilters({ filters, categoryName }: ActiveFiltersProps) {
  if (!hasActiveFilters(filters)) return null;

  const chips: Chip[] = [];

  if (filters.q) {
    chips.push({ key: "q", label: `“${filters.q}”`, href: catalogHref(filters, { q: "" }) });
  }
  if (filters.category) {
    chips.push({ key: "category", label: categoryName ?? filters.category, href: catalogHref(filters, { category: null }) });
  }
  for (const scent of filters.scents) {
    chips.push({
      key: `scent-${scent}`,
      label: SCENT_FAMILY_LABELS[scent],
      href: catalogHref(filters, { scents: filters.scents.filter((item) => item !== scent) }),
    });
  }
  for (const wax of filters.waxes) {
    chips.push({ key: `wax-${wax}`, label: wax, href: catalogHref(filters, { waxes: filters.waxes.filter((item) => item !== wax) }) });
  }
  if (filters.minPriceInCents !== null || filters.maxPriceInCents !== null) {
    chips.push({
      key: "price",
      label: priceLabel(filters.minPriceInCents, filters.maxPriceInCents),
      href: catalogHref(filters, { minPriceInCents: null, maxPriceInCents: null }),
    });
  }
  if (filters.inStock) {
    chips.push({ key: "instock", label: "In stock", href: catalogHref(filters, { inStock: false }) });
  }

  return (
    <ul aria-label="Active filters" className="flex flex-wrap items-center gap-2">
      {chips.map((chip) => (
        <li key={chip.key}>
          <Link
            href={chip.href}
            scroll={false}
            className="group inline-flex min-h-9 items-center gap-2 border border-candle-border bg-candle-surface px-3 text-sm transition-colors hover:border-candle-primary"
          >
            <span className="sr-only">Remove filter: </span>
            {chip.label}
            <X className="size-3.5 text-candle-muted group-hover:text-candle-primary" strokeWidth={1.5} aria-hidden="true" />
          </Link>
        </li>
      ))}
      {chips.length > 1 && (
        <li>
          <Link
            href={catalogHref(EMPTY_FILTERS, { sort: filters.sort })}
            scroll={false}
            className="inline-flex min-h-9 items-center px-2 text-sm text-candle-muted underline underline-offset-4 transition-colors hover:text-candle-primary"
          >
            Clear all
          </Link>
        </li>
      )}
    </ul>
  );
}
