"use client";

import { useMemo } from "react";
import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import { z } from "zod";

import { siteConfig } from "@/lib/config";
import { calculateTotals, type CouponRule, type OrderTotals } from "@/lib/pricing";

/* ──────────────────────────────────────────────────────────────────────────
 * Types
 * ────────────────────────────────────────────────────────────────────────── */

/** A line in the cart. Price/title are a *display snapshot*: the server re-prices at checkout. */
export interface CartItem {
  variantId: string;
  productId: string;
  productSlug: string;
  productTitle: string;
  variantTitle: string;
  sku: string;
  image: string | null;
  priceInCents: number;
  compareAtPrice: number | null;
  quantity: number;
  /** min(live stock, per-line cap) at the time it was last synced: the quantity ceiling. */
  maxQuantity: number;
}

/** What the product page passes in when adding: the live stock rides along to set the ceiling. */
export type CartItemInput = Omit<CartItem, "quantity" | "maxQuantity"> & {
  inventoryCount: number;
};

export type AddToCartResult =
  | { ok: true; quantity: number; /** true if we added fewer than requested because of stock */ clamped: boolean }
  | { ok: false; reason: "out_of_stock" | "max_reached" };

export type QuantityUpdateResult = "ok" | "clamped" | "removed" | "missing";

/** Fresh server data for a variant, used by `reconcile`. */
export interface StockSnapshot {
  variantId: string;
  inventoryCount: number;
  priceInCents: number;
  compareAtPrice: number | null;
}

export interface ReconcileReport {
  /** Lines dropped because the variant is gone or sold out. */
  removed: CartItem[];
  /** Lines whose quantity or price changed. */
  adjusted: CartItem[];
}

interface CartState {
  items: CartItem[];
  coupon: CouponRule | null;
  /** Cart drawer open/closed (not persisted). */
  isOpen: boolean;
  /** False on the server and during the first client render: see CartHydrator. */
  hasHydrated: boolean;

  addItem: (input: CartItemInput, quantity?: number) => AddToCartResult;
  updateQuantity: (variantId: string, quantity: number) => QuantityUpdateResult;
  removeItem: (variantId: string) => void;
  clear: () => void;
  reconcile: (snapshots: readonly StockSnapshot[]) => ReconcileReport;
  applyCoupon: (coupon: CouponRule) => void;
  clearCoupon: () => void;
  openCart: () => void;
  closeCart: () => void;
  setOpen: (open: boolean) => void;
  setHasHydrated: (value: boolean) => void;
}

/* ──────────────────────────────────────────────────────────────────────────
 * Persistence
 * ────────────────────────────────────────────────────────────────────────── */

export const CART_STORAGE_KEY = "candle-cart";

/**
 * localStorage that never throws (private mode, blocked cookies, quota exceeded):
 * in those cases the cart simply lives in memory for the session.
 */
const safeStorage: StateStorage = {
  getItem: (name) => {
    try {
      return window.localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name, value) => {
    try {
      window.localStorage.setItem(name, value);
    } catch {
      /* storage unavailable: keep the in-memory cart */
    }
  },
  removeItem: (name) => {
    try {
      window.localStorage.removeItem(name);
    } catch {
      /* storage unavailable */
    }
  },
};

/** Whatever is in localStorage is untrusted (old versions, manual edits): validate before use. */
const persistedCartSchema = z.object({
  items: z.array(
    z.object({
      variantId: z.string().min(1),
      productId: z.string(),
      productSlug: z.string(),
      productTitle: z.string(),
      variantTitle: z.string(),
      sku: z.string(),
      image: z.string().nullable(),
      priceInCents: z.number().int().nonnegative(),
      compareAtPrice: z.number().int().nullable(),
      quantity: z.number().int().min(1),
      maxQuantity: z.number().int().min(1),
    }),
  ),
  coupon: z
    .object({
      code: z.string().min(1),
      discountPercent: z.number().nullable(),
      discountAmount: z.number().nullable(),
      minOrderValue: z.number(),
    })
    .nullable(),
});

function lineCap(inventoryCount: number): number {
  if (!Number.isFinite(inventoryCount)) return 0;
  return Math.max(0, Math.min(Math.floor(inventoryCount), siteConfig.maxQuantityPerLine));
}

/* ──────────────────────────────────────────────────────────────────────────
 * Store
 * ────────────────────────────────────────────────────────────────────────── */

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      coupon: null,
      isOpen: false,
      hasHydrated: false,

      addItem: (input, quantity = 1) => {
        const { inventoryCount, ...rest } = input;
        const cap = lineCap(inventoryCount);
        if (cap <= 0) return { ok: false, reason: "out_of_stock" };

        const wanted = Number.isFinite(quantity) ? Math.max(1, Math.floor(quantity)) : 1;
        const existing = get().items.find((item) => item.variantId === rest.variantId);
        const current = existing?.quantity ?? 0;

        // Already holding every unit we're allowed to sell.
        if (current >= cap) return { ok: false, reason: "max_reached" };

        const next = Math.min(current + wanted, cap);
        const line: CartItem = { ...rest, quantity: next, maxQuantity: cap };

        set((state) => ({
          items: existing
            ? state.items.map((item) => (item.variantId === line.variantId ? line : item))
            : [...state.items, line],
        }));

        return { ok: true, quantity: next, clamped: current + wanted > cap };
      },

      updateQuantity: (variantId, quantity) => {
        const item = get().items.find((line) => line.variantId === variantId);
        if (!item) return "missing";

        const wanted = Number.isFinite(quantity) ? Math.floor(quantity) : item.quantity;
        if (wanted <= 0) {
          get().removeItem(variantId);
          return "removed";
        }

        const next = Math.min(wanted, item.maxQuantity);
        set((state) => ({
          items: state.items.map((line) => (line.variantId === variantId ? { ...line, quantity: next } : line)),
        }));
        return next < wanted ? "clamped" : "ok";
      },

      removeItem: (variantId) =>
        set((state) => {
          const items = state.items.filter((line) => line.variantId !== variantId);
          return { items, coupon: items.length === 0 ? null : state.coupon };
        }),

      clear: () => set({ items: [], coupon: null }),

      reconcile: (snapshots) => {
        const byVariant = new Map(snapshots.map((snapshot) => [snapshot.variantId, snapshot]));
        const kept: CartItem[] = [];
        const removed: CartItem[] = [];
        const adjusted: CartItem[] = [];

        for (const item of get().items) {
          const snapshot = byVariant.get(item.variantId);
          const cap = snapshot ? lineCap(snapshot.inventoryCount) : 0;

          if (!snapshot || cap <= 0) {
            removed.push(item);
            continue;
          }

          const quantity = Math.min(item.quantity, cap);
          const next: CartItem = {
            ...item,
            priceInCents: snapshot.priceInCents,
            compareAtPrice: snapshot.compareAtPrice,
            maxQuantity: cap,
            quantity,
          };
          if (quantity !== item.quantity || snapshot.priceInCents !== item.priceInCents) {
            adjusted.push(next);
          }
          kept.push(next);
        }

        set((state) => ({ items: kept, coupon: kept.length === 0 ? null : state.coupon }));
        return { removed, adjusted };
      },

      applyCoupon: (coupon) => set({ coupon }),
      clearCoupon: () => set({ coupon: null }),

      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),
      setOpen: (open) => set({ isOpen: open }),
      setHasHydrated: (value) => set({ hasHydrated: value }),
    }),
    {
      name: CART_STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => safeStorage),
      // Only the cart contents persist: never the drawer state or hydration flag.
      partialize: (state) => ({ items: state.items, coupon: state.coupon }),
      /**
       * `skipHydration` stops zustand reading localStorage while the module loads. Reading it
       * synchronously would make the very first client render differ from the server HTML
       * (server: empty cart, client: saved cart) → hydration mismatch. <CartHydrator /> calls
       * `useCart.persist.rehydrate()` after mount instead.
       */
      skipHydration: true,
      merge: (persisted, current) => {
        const parsed = persistedCartSchema.safeParse(persisted);
        if (!parsed.success) return current;
        return {
          ...current,
          items: parsed.data.items.map((item) => ({
            ...item,
            quantity: Math.min(item.quantity, item.maxQuantity),
          })),
          coupon: parsed.data.coupon,
        };
      },
    },
  ),
);

/* ──────────────────────────────────────────────────────────────────────────
 * Hydration-safe selectors: use these in components instead of raw `useCart(s => s.items)`
 * so server HTML and the first client render are always identical (empty cart).
 * ────────────────────────────────────────────────────────────────────────── */

const EMPTY_ITEMS: readonly CartItem[] = Object.freeze([]);

/** Cart lines (empty until the persisted cart has been loaded). */
export function useCartItems(): readonly CartItem[] {
  const items = useCart((state) => state.items);
  const hasHydrated = useCart((state) => state.hasHydrated);
  return hasHydrated ? items : EMPTY_ITEMS;
}

/** Total units in the cart, for the navbar badge. */
export function useCartCount(): number {
  return useCart((state) =>
    state.hasHydrated ? state.items.reduce((sum, item) => sum + item.quantity, 0) : 0,
  );
}

/** The applied coupon, once hydrated. */
export function useCartCoupon(): CouponRule | null {
  return useCart((state) => (state.hasHydrated ? state.coupon : null));
}

/** Subtotal / discount / shipping / total + free-shipping progress, via the shared pricing module. */
export function useCartTotals(): OrderTotals {
  const items = useCartItems();
  const coupon = useCartCoupon();
  return useMemo(() => calculateTotals(items, coupon), [items, coupon]);
}
