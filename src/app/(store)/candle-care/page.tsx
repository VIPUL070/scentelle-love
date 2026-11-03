import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Candle care",
  description:
    "How to burn a soy candle with a wood wick: the first burn, wick trimming, safety, and fixes for tunnelling, soot and a flame that keeps going out.",
  alternates: { canonical: "/candle-care" },
};

const firstBurn = [
  "Light the wick across its full width, not just one corner.",
  "Let the wax melt all the way to the edge of the jar. Allow about an hour for every inch (2.5 cm) of jar width, usually 2 to 3 hours.",
  "Snuff the flame. The first burn sets the wax “memory”, so a short one causes tunnelling later.",
];

const everyBurn = [
  "Trim the wick to about 3 mm (⅛ inch) before each burn. Remove trimmed bits from the wax.",
  "Burn for no more than 3 to 4 hours at a time, then let the candle cool fully before relighting.",
  "Keep it on a heat-resistant surface, away from drafts, fans, vents and anything that can catch fire.",
  "Put the flame out with a snuffer or wick dipper. It is cleaner than blowing, and it avoids smoke and hot wax spatter.",
  "Stop using the candle when about 1 cm (½ inch) of wax remains, so the glass never overheats.",
];

const fixes: { problem: string; fix: string }[] = [
  {
    problem: "The wax burns down the middle and leaves a ring on the glass (tunnelling)",
    fix: "Next time, burn the candle until the whole surface is liquid. To rescue one now, warm the top with a hair dryer on low until the ring softens and levels.",
  },
  {
    problem: "The flame is tall, flickering or leaving soot",
    fix: "Snuff it, let it cool, trim the wick to 3 mm and move it away from drafts before relighting.",
  },
  {
    problem: "The wood wick keeps going out",
    fix: "Trim the wick to 3 mm and relight across its full width. If the wick is drowning in melted wax, carefully pour a little off.",
  },
  {
    problem: "White, frosty patches on the wax",
    fix: "This is natural with soy wax and only cosmetic. It does not affect the scent or the burn.",
  },
];

export default function CandleCarePage() {
  return (
    <article className="container-page py-16 sm:py-24">
      <header className="max-w-2xl">
        <h1 className="font-display text-display-lg">Candle care</h1>
        <p className="mt-5 text-lg leading-relaxed text-candle-muted">
          A little care on the first burn and before every burn gives you an even melt, a steady flame and the full
          scent, down to the last centimetre of wax.
        </p>
      </header>

      <div className="mt-14 grid gap-14 lg:grid-cols-2 lg:gap-20">
        <section aria-labelledby="first-burn">
          <h2 id="first-burn" className="font-display text-3xl">
            The first burn
          </h2>
          <ol className="mt-5 list-decimal space-y-3 pl-5 leading-relaxed marker:text-candle-accent-hover">
            {firstBurn.map((step) => (
              <li key={step} className="pl-2">
                {step}
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="every-burn">
          <h2 id="every-burn" className="font-display text-3xl">
            Every burn after
          </h2>
          <ul className="mt-5 list-disc space-y-3 pl-5 leading-relaxed marker:text-candle-accent-hover">
            {everyBurn.map((tip) => (
              <li key={tip} className="pl-2">
                {tip}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section aria-labelledby="safety" className="mt-16 max-w-3xl border-l-2 border-candle-accent bg-candle-surface px-6 py-6 sm:px-8">
        <h2 id="safety" className="font-display text-2xl">
          Safety
        </h2>
        <p className="mt-3 leading-relaxed text-candle-muted">
          Never leave a burning candle unattended or go to sleep with one lit. Keep candles out of reach of children
          and pets, and never move a candle while the wax is liquid.
        </p>
      </section>

      <section aria-labelledby="fixes" className="mt-16 max-w-3xl">
        <h2 id="fixes" className="font-display text-3xl">
          If something looks off
        </h2>
        <dl className="mt-6 divide-y divide-candle-border border-y border-candle-border">
          {fixes.map(({ problem, fix }) => (
            <div key={problem} className="grid gap-2 py-5 sm:grid-cols-[1fr_1.3fr] sm:gap-8">
              <dt className="font-medium">{problem}</dt>
              <dd className="leading-relaxed text-candle-muted">{fix}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="mt-16">
        <Button asChild size="lg">
          <Link href="/shop">Shop candles</Link>
        </Button>
      </div>
    </article>
  );
}
