import type { Metadata } from "next";

import { CartView } from "@/components/store/cart-view";

export const metadata: Metadata = {
  title: "Your cart",
  robots: { index: false, follow: true },
};

export default function CartPage() {
  return (
    <div className="container-page py-10 sm:py-14">
      <h1 className="font-display text-display-md">Your cart</h1>
      <CartView />
    </div>
  );
}
