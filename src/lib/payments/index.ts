import "server-only";

import type { PaymentProvider } from "@/lib/validations/checkout";
import { isRazorpayConfigured } from "@/lib/payments/razorpay";
import { isStripeConfigured } from "@/lib/payments/stripe";

/** Providers whose keys are present in the environment, Razorpay first (the default for INR). */
export function availableProviders(): PaymentProvider[] {
  const providers: PaymentProvider[] = [];
  if (isRazorpayConfigured()) providers.push("RAZORPAY");
  if (isStripeConfigured()) providers.push("STRIPE");
  return providers;
}
