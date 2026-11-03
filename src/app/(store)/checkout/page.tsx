import type { Metadata } from "next";

import { CheckoutView } from "@/components/store/checkout-view";
import { availableProviders } from "@/lib/payments";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false, follow: false },
};

// Provider availability comes from environment variables: read it per request, not at build time.
export const dynamic = "force-dynamic";

export default function CheckoutPage() {
  return (
    <div className="container-page py-10 sm:py-14">
      <h1 className="font-display text-display-md">Checkout</h1>
      <CheckoutView providers={availableProviders()} />
    </div>
  );
}
