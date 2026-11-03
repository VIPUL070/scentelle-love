"use client";

import { useEffect } from "react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { siteConfig } from "@/lib/config";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main id="main-content" className="flex min-h-dvh flex-col items-center justify-center bg-candle-canvas px-6 py-16 text-center">
      <h1 className="font-display text-4xl sm:text-5xl">This page didn&apos;t load</h1>
      <p className="mt-4 max-w-md text-candle-muted">
        Something went wrong on our side. Try again, and if it keeps happening, email{" "}
        <a href={`mailto:${siteConfig.contactEmail}`} className="underline underline-offset-4">
          {siteConfig.contactEmail}
        </a>
        {error.digest ? ` and quote reference ${error.digest}.` : "."}
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button size="lg" onClick={reset}>
          Try again
        </Button>
        <Button asChild variant="outline" size="lg">
          <Link href="/">Go to the homepage</Link>
        </Button>
      </div>
    </main>
  );
}
