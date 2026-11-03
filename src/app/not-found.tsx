import Link from "next/link";

import { Logo } from "@/components/store/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main id="main-content" className="flex min-h-dvh flex-col items-center justify-center bg-candle-canvas px-6 py-16 text-center">
      <Logo />
      <p className="mt-16 font-display text-[7rem] font-medium leading-none text-candle-accent sm:text-[10rem]">404</p>
      <h1 className="mt-4 font-display text-3xl sm:text-4xl">We can&apos;t find that page</h1>
      <p className="mt-3 max-w-md text-candle-muted">
        The link may be out of date or mistyped. Head back to the shop to find what you were looking for.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button asChild size="lg">
          <Link href="/shop">Shop candles</Link>
        </Button>
        <Button asChild variant="outline" size="lg">
          <Link href="/">Go to the homepage</Link>
        </Button>
      </div>
    </main>
  );
}
