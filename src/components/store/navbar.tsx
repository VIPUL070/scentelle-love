"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignedIn, SignedOut, SignInButton, UserButton } from "@clerk/nextjs";
import { motion, useReducedMotion } from "framer-motion";
import {
  ChevronDown,
  Package,
  ShoppingBag,
  User,
  LayoutDashboard,
} from "lucide-react";
import { ThemeToggle } from "@/components/store/theme-toggle";
import { IconButton, iconButtonClass } from "@/components/store/icon-button";
import { Logo } from "@/components/store/logo";
import { MobileNav } from "@/components/store/mobile-nav";
import { SearchDialog } from "@/components/store/search-dialog";
import { useCart, useCartCount } from "@/hooks/use-cart";
import { primaryNav, scentLinks, type NavLink } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import { useIsAdmin } from "@/hooks/use-is-admin";

// The underline lives on an inner <span class="link-underline"> so it sits under the text,
// not at the bottom of the 44px-tall hit area.
const desktopLink =
  "inline-flex min-h-touch items-center text-[0.8125rem] font-medium uppercase tracking-caps text-candle-primary transition-colors hover:text-candle-accent-hover";

function isActive(pathname: string, href: string): boolean {
  if (href.startsWith("/#")) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function CartButton() {
  const pathname = usePathname();
  const count = useCartCount();
  const openCart = useCart((state) => state.openCart);
  const reduceMotion = useReducedMotion();

  const label =
    count > 0 ? `Cart, ${count} ${count === 1 ? "item" : "items"}` : "Cart";

  const badge =
    count > 0 ? (
      <motion.span
        // New key per count → the badge pops each time the number changes.
        key={count}
        initial={reduceMotion ? false : { scale: 1.6 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 520, damping: 18 }}
        className="absolute right-0.5 top-1.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-candle-accent px-1 text-[0.625rem] font-semibold leading-none text-candle-primary"
        aria-hidden="true"
      >
        {count > 9 ? "9+" : count}
      </motion.span>
    ) : null;

  // On the cart / checkout pages the drawer would just duplicate the page, so link instead.
  if (pathname.startsWith("/cart") || pathname.startsWith("/checkout")) {
    return (
      <Link href="/cart" aria-label={label} className={iconButtonClass}>
        <ShoppingBag className="size-5" strokeWidth={1.5} />
        {badge}
      </Link>
    );
  }

  return (
    <IconButton aria-label={label} onClick={openCart}>
      <ShoppingBag className="size-5" strokeWidth={1.5} />
      {badge}
    </IconButton>
  );
}

function ScentsMenu() {
  return (
    // The panel is revealed by hover *or* keyboard focus (`group-focus-within`), so it works
    // without JS state and stays reachable with Tab.
    <div className="group relative">
      <button
        type="button"
        aria-haspopup="true"
        className={cn(desktopLink, "gap-1.5")}
      >
        Scents
        <ChevronDown
          className="size-3.5 transition-transform duration-300 ease-luxe group-hover:rotate-180 group-focus-within:rotate-180"
          strokeWidth={1.5}
        />
      </button>

      <div
        className={cn(
          "invisible absolute left-1/2 top-full z-50 w-80 -translate-x-1/2 translate-y-1 pt-3 opacity-0 transition-all duration-200 ease-luxe",
          "group-hover:visible group-hover:translate-y-0 group-hover:opacity-100",
          "group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100"
        )}
      >
        <ul className="border border-candle-border bg-candle-canvas p-2 shadow-lift">
          {scentLinks.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="flex min-h-touch flex-col justify-center px-4 py-2 transition-colors hover:bg-candle-surface"
              >
                <span className="font-display text-lg leading-tight">
                  {link.label}
                </span>
                <span className="text-xs normal-case tracking-normal text-candle-muted">
                  {link.description}
                </span>
              </Link>
            </li>
          ))}
          <li className="mt-1 border-t border-candle-border">
            <Link
              href="/shop"
              className="flex min-h-touch items-center px-4 text-xs font-medium uppercase tracking-caps hover:bg-candle-surface"
            >
              View all candles
            </Link>
          </li>
        </ul>
      </div>
    </div>
  );
}

function NavItem({ link, pathname }: { link: NavLink; pathname: string }) {
  const active = isActive(pathname, link.href);
  return (
    <Link
      href={link.href}
      aria-current={active ? "page" : undefined}
      className={desktopLink}
    >
      <span className={cn("link-underline", active && "after:scale-x-100")}>
        {link.label}
      </span>
    </Link>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const isAdmin = useIsAdmin();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b border-candle-border/70 bg-candle-canvas/90 backdrop-blur-md transition-shadow duration-300",
        scrolled && "shadow-soft"
      )}
    >
      <div className="container-page grid h-16 grid-cols-[1fr_auto_1fr] items-center lg:h-[4.75rem]">
        {/* Left: hamburger (mobile) / primary nav (desktop) */}
        <div className="flex items-center">
          <MobileNav />
          <nav
            aria-label="Primary"
            className="hidden items-center gap-8 lg:flex"
          >
            <NavItem link={primaryNav.shop} pathname={pathname} />
            <ScentsMenu />
            {primaryNav.rest.map((link) => (
              <NavItem key={link.href} link={link} pathname={pathname} />
            ))}
          </nav>
        </div>

        {/* Centre: wordmark */}
        <Logo />

        {/* Right: actions */}
        <div className="flex items-center justify-end">
          {isAdmin && (
            <Link
              href="/admin"
              className={cn(desktopLink, "mr-3 hidden xl:inline-flex")}
            >
              <span className="link-underline">Admin</span>
            </Link>
          )}
          <SearchDialog />
          <ThemeToggle className="hidden sm:inline-flex" />

          <div className="hidden sm:flex sm:items-center">
            <SignedOut>
              <SignInButton mode="modal">
                <IconButton aria-label="Sign in">
                  <User className="size-5" strokeWidth={1.5} />
                </IconButton>
              </SignInButton>
            </SignedOut>
            <SignedIn>
              <div className="flex size-11 items-center justify-center">
                <UserButton>
                  <UserButton.MenuItems>
                    <UserButton.Link
                      label="My orders"
                      labelIcon={<Package className="size-4" />}
                      href="/account"
                    />
                    {isAdmin && (
                      <UserButton.Link
                        label="Admin dashboard"
                        labelIcon={<LayoutDashboard className="size-4" />}
                        href="/admin"
                      />
                    )}
                  </UserButton.MenuItems>
                </UserButton>
              </div>
            </SignedIn>
          </div>

          <CartButton />
        </div>
      </div>
    </header>
  );
}
