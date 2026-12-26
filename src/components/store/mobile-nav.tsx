"use client";

import { useState } from "react";
import Link from "next/link";
import { SignedIn, SignedOut, SignInButton, useUser } from "@clerk/nextjs";
import { motion, useReducedMotion } from "framer-motion";
import { Instagram, Menu, X } from "lucide-react";
import { ThemeToggle } from "@/components/store/theme-toggle";
import { IconButton } from "@/components/store/icon-button";
import { Logo } from "@/components/store/logo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { siteConfig } from "@/lib/config";
import { primaryNav, scentLinks } from "@/lib/navigation";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Hamburger + full-height slide-over menu for screens below `lg`. */
export function MobileNav() {
  const [open, setOpen] = useState(false);
  const reduceMotion = useReducedMotion();
  const { user } = useUser();
  const isAdmin = user?.publicMetadata?.role === "ADMIN";

  // Each item eases in from the left once, when the menu opens (not on every re-render).
  const item = (index: number) => ({
    initial: reduceMotion ? false : ({ opacity: 0, x: -14 } as const),
    animate: { opacity: 1, x: 0 },
    transition: { duration: 0.5, ease: EASE, delay: reduceMotion ? 0 : 0.12 + index * 0.05 },
  });

  const bigLink =
    "flex min-h-touch items-center font-display text-[2rem] leading-tight text-candle-primary transition-colors hover:text-candle-accent-hover";

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <IconButton aria-label="Open menu" className="lg:hidden">
          <Menu className="size-6" strokeWidth={1.5} />
        </IconButton>
      </SheetTrigger>

      <SheetContent side="left" hideCloseButton aria-describedby={undefined} className="overflow-y-auto">
        <SheetTitle className="sr-only">Menu</SheetTitle>

        <div className="flex h-16 shrink-0 items-center justify-between border-b border-candle-border pl-6 pr-2">
          <SheetClose asChild>
            <Logo compact className="items-start" />
          </SheetClose>
          <SheetClose asChild>
            <IconButton aria-label="Close menu">
              <X className="size-5" strokeWidth={1.5} />
            </IconButton>
          </SheetClose>
        </div>

        <nav aria-label="Mobile" className="flex-1 px-6 py-8">
          <ul className="flex flex-col gap-1">
            <motion.li {...item(0)}>
              <SheetClose asChild>
                <Link href={primaryNav.shop.href} className={bigLink}>
                  {primaryNav.shop.label}
                </Link>
              </SheetClose>
            </motion.li>

            <motion.li {...item(1)}>
              <p className="pb-1 pt-4 text-sm text-candle-muted">Find your scent</p>
              <ul className="flex flex-col border-l border-candle-border pl-4">
                {scentLinks.map((link) => (
                  <li key={link.href}>
                    <SheetClose asChild>
                      <Link
                        href={link.href}
                        className="flex min-h-touch flex-col justify-center transition-colors hover:text-candle-accent-hover"
                      >
                        <span className="font-display text-xl leading-tight">{link.label}</span>
                        <span className="text-xs text-candle-muted">{link.description}</span>
                      </Link>
                    </SheetClose>
                  </li>
                ))}
              </ul>
            </motion.li>

            {primaryNav.rest.map((link, index) => (
              <motion.li key={link.href} {...item(index + 2)} className={index === 0 ? "pt-4" : undefined}>
                <SheetClose asChild>
                  <Link href={link.href} className={bigLink}>
                    {link.label}
                  </Link>
                </SheetClose>
              </motion.li>
            ))}
          </ul>
        </nav>

        <div className="mt-auto space-y-5 border-t border-candle-border px-6 py-6">
          <SignedOut>
            <SignInButton mode="modal">
              <Button variant="outline" fullWidth onClick={() => setOpen(false)}>
                Sign in
              </Button>
            </SignInButton>
          </SignedOut>

          <SignedIn>
            <div className="flex flex-col gap-1">
              <SheetClose asChild>
                <Link href="/account" className="flex min-h-touch items-center text-sm hover:text-candle-accent-hover">
                  My account and orders
                </Link>
              </SheetClose>
              {isAdmin && (
                <SheetClose asChild>
                  <Link href="/admin" className="flex min-h-touch items-center text-sm hover:text-candle-accent-hover">
                    Admin dashboard
                  </Link>
                </SheetClose>
              )}
            </div>
          </SignedIn>
          <ThemeToggle showLabel />
          <div className="flex items-center justify-between text-sm text-candle-muted">
            <a href={`mailto:${siteConfig.contactEmail}`} className="hover:text-candle-primary">
              {siteConfig.contactEmail}
            </a>
            <a
              href={siteConfig.social.instagram}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="inline-flex size-11 items-center justify-center hover:text-candle-primary"
            >
              <Instagram className="size-5" strokeWidth={1.5} />
            </a>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
