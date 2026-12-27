import { beforeEach, describe, expect, it } from "vitest";

import { CART_STORAGE_KEY, useCart, type CartItemInput } from "@/hooks/use-cart";
import { siteConfig } from "@/lib/config";

function input(overrides: Partial<CartItemInput> = {}): CartItemInput {
  return {
    variantId: "v1",
    productId: "p1",
    productSlug: "white-oudh-jar-candle",
    productTitle: "White Oudh Jar Candle",
    variantTitle: "Small",
    sku: "WOJ-S",
    image: null,
    priceInCents: 15900,
    compareAtPrice: null,
    inventoryCount: 5,
    ...overrides,
  };
}

const cart = () => useCart.getState();
const quantityOf = (variantId: string) => cart().items.find((item) => item.variantId === variantId)?.quantity;

beforeEach(() => {
  useCart.setState({ items: [], coupon: null, isOpen: false, hasHydrated: false });
});

describe("addItem", () => {
  it("adds a line with quantity 1 and a ceiling from the live stock", () => {
    expect(cart().addItem(input())).toEqual({ ok: true, quantity: 1, clamped: false });
    expect(cart().items).toHaveLength(1);
    expect(cart().items[0]).toMatchObject({ variantId: "v1", quantity: 1, maxQuantity: 5 });
    expect("inventoryCount" in (cart().items[0] ?? {})).toBe(false);
  });

  it("refuses a sold-out variant", () => {
    expect(cart().addItem(input({ inventoryCount: 0 }))).toEqual({ ok: false, reason: "out_of_stock" });
    expect(cart().addItem(input({ inventoryCount: -3 }))).toEqual({ ok: false, reason: "out_of_stock" });
    expect(cart().items).toHaveLength(0);
  });

  it("adds to an existing line instead of duplicating it", () => {
    cart().addItem(input());
    cart().addItem(input(), 2);
    expect(cart().items).toHaveLength(1);
    expect(quantityOf("v1")).toBe(3);
  });

  it("never lets the cart hold more than the stock, and says it clamped", () => {
    expect(cart().addItem(input({ inventoryCount: 3 }), 10)).toEqual({ ok: true, quantity: 3, clamped: true });
    expect(cart().addItem(input({ inventoryCount: 3 }))).toEqual({ ok: false, reason: "max_reached" });
    expect(quantityOf("v1")).toBe(3);
  });

  it("caps a line at the per-line maximum even when stock is higher", () => {
    cart().addItem(input({ inventoryCount: 500 }), 99);
    expect(quantityOf("v1")).toBe(siteConfig.maxQuantityPerLine);
  });

  it("treats a nonsense quantity as 1", () => {
    cart().addItem(input(), Number.NaN);
    expect(quantityOf("v1")).toBe(1);
    cart().addItem(input({ variantId: "v2" }), -4);
    expect(quantityOf("v2")).toBe(1);
    cart().addItem(input({ variantId: "v3" }), 2.9);
    expect(quantityOf("v3")).toBe(2);
  });
});

describe("updateQuantity and removeItem", () => {
  beforeEach(() => {
    cart().addItem(input(), 2);
  });

  it("reports a missing line", () => {
    expect(cart().updateQuantity("nope", 3)).toBe("missing");
  });

  it("sets a quantity, clamping to the ceiling", () => {
    expect(cart().updateQuantity("v1", 4)).toBe("ok");
    expect(quantityOf("v1")).toBe(4);
    expect(cart().updateQuantity("v1", 99)).toBe("clamped");
    expect(quantityOf("v1")).toBe(5);
  });

  it("removes the line at zero or below", () => {
    expect(cart().updateQuantity("v1", 0)).toBe("removed");
    expect(cart().items).toHaveLength(0);
  });

  it("ignores a NaN quantity", () => {
    expect(cart().updateQuantity("v1", Number.NaN)).toBe("ok");
    expect(quantityOf("v1")).toBe(2);
  });

  it("drops the coupon when the last line is removed, but keeps it while other lines remain", () => {
    const coupon = { code: "SAVE10", discountPercent: 10, discountAmount: null, minOrderValue: 0 };
    cart().addItem(input({ variantId: "v2" }));
    cart().applyCoupon(coupon);
    cart().removeItem("v1");
    expect(cart().coupon).toEqual(coupon);
    cart().removeItem("v2");
    expect(cart().coupon).toBeNull();
  });

  it("clear() empties the cart and the coupon", () => {
    cart().applyCoupon({ code: "X", discountPercent: 5, discountAmount: null, minOrderValue: 0 });
    cart().clear();
    expect(cart().items).toEqual([]);
    expect(cart().coupon).toBeNull();
  });
});

describe("reconcile (refreshing the cart against live stock and prices)", () => {
  beforeEach(() => {
    cart().addItem(input({ variantId: "keep", priceInCents: 10000, inventoryCount: 9 }), 3);
    cart().addItem(input({ variantId: "gone", inventoryCount: 9 }), 1);
    cart().addItem(input({ variantId: "soldout", inventoryCount: 9 }), 1);
    cart().addItem(input({ variantId: "less", inventoryCount: 9 }), 4);
    cart().addItem(input({ variantId: "pricier", priceInCents: 10000, inventoryCount: 9 }), 1);
  });

  it("removes missing and sold-out lines, trims quantities, and reports price changes", () => {
    const report = cart().reconcile([
      { variantId: "keep", inventoryCount: 9, priceInCents: 10000, compareAtPrice: null },
      { variantId: "soldout", inventoryCount: 0, priceInCents: 15900, compareAtPrice: null },
      { variantId: "less", inventoryCount: 2, priceInCents: 15900, compareAtPrice: null },
      { variantId: "pricier", inventoryCount: 9, priceInCents: 12000, compareAtPrice: 15000 },
    ]);

    expect(report.removed.map((item) => item.variantId).sort()).toEqual(["gone", "soldout"]);
    expect(report.adjusted.map((item) => item.variantId).sort()).toEqual(["less", "pricier"]);
    expect(quantityOf("less")).toBe(2);
    expect(cart().items.find((item) => item.variantId === "pricier")).toMatchObject({ priceInCents: 12000, compareAtPrice: 15000 });
    expect(quantityOf("keep")).toBe(3);
    expect(cart().items.map((item) => item.variantId).sort()).toEqual(["keep", "less", "pricier"]);
  });

  it("empties the cart and the coupon when nothing is available any more", () => {
    cart().applyCoupon({ code: "SAVE10", discountPercent: 10, discountAmount: null, minOrderValue: 0 });
    cart().reconcile([]);
    expect(cart().items).toEqual([]);
    expect(cart().coupon).toBeNull();
  });
});

describe("drawer state", () => {
  it("opens, closes and sets", () => {
    cart().openCart();
    expect(cart().isOpen).toBe(true);
    cart().closeCart();
    expect(cart().isOpen).toBe(false);
    cart().setOpen(true);
    expect(cart().isOpen).toBe(true);
  });
});

describe("persistence", () => {
  const options = () => useCart.persist.getOptions();

  it("stores only the cart contents under a stable key, never the drawer or hydration flags", () => {
    expect(options().name).toBe(CART_STORAGE_KEY);
    cart().addItem(input());
    cart().openCart();
    const saved = options().partialize?.(cart());
    expect(Object.keys(saved ?? {}).sort()).toEqual(["coupon", "items"]);
  });

  it("restores a valid saved cart, clamping any quantity above its ceiling", () => {
    const merge = options().merge!;
    const current = cart();
    const saved = {
      items: [{ ...input(), inventoryCount: undefined, quantity: 9, maxQuantity: 3 }].map(({ inventoryCount: _ignored, ...line }) => line),
      coupon: null,
    };
    const merged = merge(saved, current) as typeof current;
    expect(merged.items[0]?.quantity).toBe(3);
    expect(merged.addItem).toBe(current.addItem);
  });

  it("ignores a saved cart that is corrupt or from an old format, instead of crashing", () => {
    const merge = options().merge!;
    const current = cart();
    for (const garbage of [null, "text", { items: "no" }, { items: [{ variantId: "" }], coupon: null }, { items: [], coupon: { code: "" } }]) {
      expect(merge(garbage, current)).toBe(current);
    }
  });

  it("rejects a saved line with a negative price or zero quantity", () => {
    const merge = options().merge!;
    const current = cart();
    const line = { variantId: "v1", productId: "p", productSlug: "s", productTitle: "T", variantTitle: "V", sku: "S", image: null, priceInCents: 100, compareAtPrice: null, quantity: 1, maxQuantity: 5 };
    expect(merge({ items: [{ ...line, priceInCents: -1 }], coupon: null }, current)).toBe(current);
    expect(merge({ items: [{ ...line, quantity: 0 }], coupon: null }, current)).toBe(current);
    expect(merge({ items: [line], coupon: null }, current)).not.toBe(current);
  });
});
