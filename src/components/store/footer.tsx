import Link from "next/link";
import { Flame, Leaf, ShieldCheck, Truck } from "lucide-react";

import { Logo } from "@/components/store/logo";
import { NewsletterForm } from "@/components/store/newsletter-form";
import { siteConfig } from "@/lib/config";
import { footerGroups } from "@/lib/navigation";
import { formatPrice } from "@/lib/utils";

const promises = [
  { icon: Flame, title: "Hand-poured", text: "Small batches, one pour at a time" },
  { icon: Leaf, title: "Natural soy wax", text: "Slow, even burn in every jar" },
  {
    icon: Truck,
    title: "Free shipping",
    text: `On orders over ${formatPrice(siteConfig.freeShippingThresholdInCents, { compact: true })}`,
  },
  { icon: ShieldCheck, title: "Secure checkout", text: "Encrypted payments, every order" },
] as const;

export function Footer() {
  return (
    <footer className="mt-24">
      <section aria-label="Our promises" className="border-y border-candle-border bg-candle-surface">
        <ul className="container-page grid grid-cols-2 gap-y-8 py-10 lg:grid-cols-4 lg:divide-x lg:divide-candle-border">
          {promises.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex flex-col items-start gap-3 pr-4 lg:items-center lg:px-6 lg:text-center">
              <Icon className="size-6 text-candle-accent-hover" strokeWidth={1.25} aria-hidden="true" />
              <div>
                <p className="font-display text-xl leading-tight">{title}</p>
                <p className="mt-1 text-sm text-candle-muted">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <div className="bg-candle-night text-candle-canvas">
        <div className="container-page grid gap-6 border-b border-candle-canvas/10 py-12 md:grid-cols-2 md:items-center md:gap-16">
          <div>
            <h2 className="font-display text-3xl leading-tight">New batches and restocks</h2>
            <p className="mt-2 text-sm text-candle-canvas/60">One email when something new is poured.</p>
          </div>
          <NewsletterForm />
        </div>

        <div className="container-page grid gap-12 py-16 md:grid-cols-[1.5fr_1fr_1fr_1fr] lg:py-20">
          <div className="max-w-sm">
            <Logo tone="light" className="items-start" />
            <p className="mt-6 font-display text-2xl leading-snug text-candle-canvas/90">{siteConfig.tagline}</p>
            <p className="mt-4 text-sm leading-relaxed text-candle-canvas/60">
              Natural soy wax and crackling wood wicks, poured by hand in small batches.
            </p>
          </div>

          {footerGroups.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <h2 className="font-sans text-xs font-medium uppercase tracking-caps text-candle-canvas/50">
                {group.title}
              </h2>
              <ul className="mt-4 flex flex-col">
                {group.links.map((link) => {
                  const className =
                    "inline-flex min-h-touch items-center text-[0.9375rem] text-candle-canvas/85 transition-colors hover:text-candle-accent";
                  return (
                    <li key={link.href}>
                      {link.href.startsWith("mailto:") ? (
                        <a href={link.href} className={className}>
                          {link.label}
                        </a>
                      ) : (
                        <Link href={link.href} className={className}>
                          {link.label}
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            </nav>
          ))}
        </div>

        <div className="border-t border-candle-canvas/10">
          <div className="container-page flex flex-col gap-2 py-5 text-sm text-candle-canvas/50 sm:flex-row sm:items-center sm:justify-between">
            <p>
              &copy; {new Date().getFullYear()} {siteConfig.name}. All rights reserved.
            </p>
            <div className="flex gap-6">
              <a
                href={siteConfig.social.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-touch items-center hover:text-candle-canvas"
              >
                Instagram
              </a>
              <a
                href={siteConfig.social.pinterest}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-touch items-center hover:text-candle-canvas"
              >
                Pinterest
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
