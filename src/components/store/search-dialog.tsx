"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

import { IconButton } from "@/components/store/icon-button";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { scentLinks } from "@/lib/navigation";

/** Header search: a full-width top sheet that sends the query to the catalog (`/shop?q=`). */
export function SearchDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setOpen(false);
    router.push(`/shop?q=${encodeURIComponent(trimmed)}`);
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <IconButton aria-label="Search">
          <Search className="size-5" strokeWidth={1.5} />
        </IconButton>
      </SheetTrigger>

      <SheetContent side="top" aria-describedby={undefined}>
        <SheetTitle className="sr-only">Search candles</SheetTitle>
        <div className="container-page py-10 sm:py-14">
          <form role="search" onSubmit={handleSubmit} className="mx-auto max-w-3xl">
            <label htmlFor="site-search" className="sr-only">
              Search by name, scent or note
            </label>
            <div className="flex items-center gap-3 border-b border-candle-primary pb-3">
              <Search className="size-6 shrink-0 text-candle-muted" strokeWidth={1.25} aria-hidden="true" />
              <input
                id="site-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by name, scent or note"
                autoComplete="off"
                enterKeyHint="search"
                className="w-full bg-transparent font-display text-2xl text-candle-primary placeholder:text-candle-muted/60 focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0 sm:text-4xl"
              />
            </div>

            <p className="mt-8 text-sm text-candle-muted">Or browse by scent</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {scentLinks.map((link) => (
                <li key={link.href}>
                  <SheetClose asChild>
                    <Link
                      href={link.href}
                      className="inline-flex min-h-touch items-center border border-candle-border px-5 text-sm transition-colors hover:border-candle-primary hover:bg-candle-surface"
                    >
                      {link.label}
                    </Link>
                  </SheetClose>
                </li>
              ))}
            </ul>
          </form>
        </div>
      </SheetContent>
    </Sheet>
  );
}
