"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { zodResolver } from "@hookform/resolvers/zod";
import { Flame } from "lucide-react";
import { useForm, type FieldPath } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";

import { confirmRazorpayPayment, createCheckout, type CheckoutLaunch } from "@/app/actions/checkout";
import { CouponBox } from "@/components/store/coupon-box";
import { ShippingMeter } from "@/components/store/shipping-meter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useCart, useCartCoupon, useCartItems, useCartTotals } from "@/hooks/use-cart";
import { useCartSync } from "@/hooks/use-cart-sync";
import { siteConfig } from "@/lib/config";
import { INDIAN_STATES } from "@/lib/india";
import { openRazorpay } from "@/lib/payments/razorpay-client";
import { cn, formatPrice } from "@/lib/utils";
import { checkoutSchema, type PaymentProvider } from "@/lib/validations/checkout";

/** The part of the checkout payload the customer types in. Items, coupon and provider come from state. */
const formSchema = checkoutSchema.pick({ email: true, shippingAddress: true, saveAddress: true, notes: true });
type FormInput = z.input<typeof formSchema>;
type FormOutput = z.output<typeof formSchema>;

const PROVIDER_LABELS: Record<PaymentProvider, { title: string; hint: string }> = {
  RAZORPAY: { title: "UPI, cards, netbanking, wallets", hint: "Pay securely with Razorpay" },
  STRIPE: { title: "Credit or debit card", hint: "Pay securely with Stripe" },
};

interface CheckoutViewProps {
  providers: PaymentProvider[];
}

function Field({
  label,
  htmlFor,
  error,
  className,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${htmlFor}-error`} role="alert" className="mt-1.5 text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

export function CheckoutView({ providers }: CheckoutViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isSignedIn, user } = useUser();

  const hasHydrated = useCart((state) => state.hasHydrated);
  const items = useCartItems();
  const coupon = useCartCoupon();
  const totals = useCartTotals();
  useCartSync(true);

  const [provider, setProvider] = useState<PaymentProvider | null>(providers[0] ?? null);
  const [submitting, setSubmitting] = useState(false);
  const [paying, setPaying] = useState(false);
  /** A Razorpay order we've already created: reopening the popup must not create (and hold stock for) a second one. */
  const [pendingLaunch, setPendingLaunch] = useState<Extract<CheckoutLaunch, { provider: "RAZORPAY" }> | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(formSchema),
    defaultValues: { shippingAddress: { country: "IN" }, saveAddress: false },
  });

  // Signed-in customers get their account email filled in (without overwriting anything they've typed).
  const accountEmail = user?.primaryEmailAddress?.emailAddress;
  useEffect(() => {
    if (accountEmail && !getValues("email")) setValue("email", accountEmail);
  }, [accountEmail, getValues, setValue]);

  useEffect(() => {
    if (searchParams.get("cancelled") === "1") {
      toast.info("Payment cancelled", { description: "Your cart is still here whenever you're ready." });
    }
  }, [searchParams]);

  if (!hasHydrated) {
    return (
      <div className="mt-10 grid gap-12 lg:grid-cols-[minmax(0,1fr)_26rem]" aria-busy="true">
        <Skeleton className="h-96 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mt-10 flex flex-col items-center border border-candle-border bg-candle-surface px-6 py-20 text-center">
        <p className="font-display text-3xl">Your cart is empty</p>
        <p className="mt-2 text-candle-muted">Add a candle to your cart to check out.</p>
        <Button asChild className="mt-8">
          <Link href="/shop">Browse candles</Link>
        </Button>
      </div>
    );
  }

  if (providers.length === 0) {
    return (
      <div className="mt-10 border border-candle-border bg-candle-surface px-6 py-12">
        <p className="font-display text-2xl">Payments aren't set up yet</p>
        <p className="mt-2 max-w-xl text-candle-muted">
          No payment provider is configured. Add the Razorpay or Stripe keys from <code>.env.example</code> to{" "}
          <code>.env.local</code> and restart the server.
        </p>
      </div>
    );
  }

  const addressError = (field: keyof FormInput["shippingAddress"]) => errors.shippingAddress?.[field]?.message;
  const describe = (id: string, hasError: boolean) => (hasError ? `${id}-error` : undefined);

  async function finishRazorpay(launch: Extract<CheckoutLaunch, { provider: "RAZORPAY" }>, response: {
    razorpay_payment_id: string;
    razorpay_order_id: string;
    razorpay_signature: string;
  }) {
    const confirmed = await confirmRazorpayPayment({
      orderNumber: launch.orderNumber,
      razorpayOrderId: response.razorpay_order_id,
      razorpayPaymentId: response.razorpay_payment_id,
      razorpaySignature: response.razorpay_signature,
    });
    // The order page empties the cart once it has loaded.
    if (confirmed.success) {
      router.push(confirmed.data.nextPath);
    } else {
      // Money may have been taken: the webhook will still confirm it. Send them to the order page.
      toast.warning(confirmed.error);
      router.push(launch.nextPath);
    }
  }

  async function startRazorpay(launch: Extract<CheckoutLaunch, { provider: "RAZORPAY" }>) {
    setPendingLaunch(launch);
    setPaying(true);
    try {
      await openRazorpay({
        ...launch.razorpay,
        onSuccess: (response) => {
          void finishRazorpay(launch, response).finally(() => setPaying(false));
        },
        onDismiss: () => {
          setPaying(false);
          toast.info("Payment not completed", {
            description: `Your items are held for ${siteConfig.reservationMinutes} minutes. Use “Complete payment” to try again.`,
          });
        },
        onFailure: (message) => toast.error("Payment failed", { description: message }),
      });
    } catch (error) {
      setPaying(false);
      toast.error(error instanceof Error ? error.message : "Couldn't open the payment window.");
    }
  }

  async function onSubmit(values: FormOutput) {
    if (!provider) return;
    setSubmitting(true);
    try {
      const result = await createCheckout({
        items: items.map((item) => ({ variantId: item.variantId, quantity: item.quantity })),
        email: values.email,
        shippingAddress: values.shippingAddress,
        saveAddress: isSignedIn ? values.saveAddress : false,
        couponCode: coupon?.code,
        paymentProvider: provider,
        notes: values.notes,
      });

      if (!result.success) {
        toast.error(result.error);
        for (const [path, messages] of Object.entries(result.fieldErrors ?? {})) {
          if (path !== "_root" && messages[0]) {
            setError(path as FieldPath<FormInput>, { message: messages[0] });
          }
        }
        return;
      }

      if (result.data.provider === "STRIPE") {
        window.location.assign(result.data.redirectUrl);
        return; // keep the button busy while the browser navigates away
      }
      await startRazorpay(result.data);
    } finally {
      setSubmitting(false);
    }
  }

  const busy = submitting || paying;

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-10 grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_26rem]">
      <div className="space-y-12">
        {pendingLaunch && (
          <div role="status" className="flex flex-col gap-3 border border-candle-accent bg-candle-surface p-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm">
              Order {pendingLaunch.orderNumber} is waiting for payment. Your items are held for {siteConfig.reservationMinutes} minutes.
            </p>
            <Button type="button" loading={paying} onClick={() => void startRazorpay(pendingLaunch)}>
              Complete payment
            </Button>
          </div>
        )}

        <section aria-labelledby="contact-heading">
          <h2 id="contact-heading" className="font-display text-2xl">
            Contact
          </h2>
          <Field label="Email" htmlFor="email" error={errors.email?.message} className="mt-4">
            <Input
              id="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={describe("email", !!errors.email)}
              {...register("email")}
            />
          </Field>
          <p className="mt-2 text-sm text-candle-muted">We'll send your order confirmation here.</p>
        </section>

        <section aria-labelledby="shipping-heading">
          <h2 id="shipping-heading" className="font-display text-2xl">
            Shipping address
          </h2>
          <input type="hidden" {...register("shippingAddress.country")} value="IN" />
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Full name" htmlFor="fullName" error={addressError("fullName")} className="sm:col-span-2">
              <Input id="fullName" autoComplete="name" aria-invalid={addressError("fullName") ? true : undefined} aria-describedby={describe("fullName", !!addressError("fullName"))} {...register("shippingAddress.fullName")} />
            </Field>
            <Field label="Mobile number" htmlFor="phone" error={addressError("phone")} className="sm:col-span-2">
              <Input id="phone" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="98765 43210" aria-invalid={addressError("phone") ? true : undefined} aria-describedby={describe("phone", !!addressError("phone"))} {...register("shippingAddress.phone")} />
            </Field>
            <Field label="Street address" htmlFor="street" error={addressError("street")} className="sm:col-span-2">
              <Input id="street" autoComplete="address-line1" aria-invalid={addressError("street") ? true : undefined} aria-describedby={describe("street", !!addressError("street"))} {...register("shippingAddress.street")} />
            </Field>
            <Field label="Apartment, landmark (optional)" htmlFor="apartment" error={addressError("apartment")} className="sm:col-span-2">
              <Input id="apartment" autoComplete="address-line2" {...register("shippingAddress.apartment")} />
            </Field>
            <Field label="City" htmlFor="city" error={addressError("city")}>
              <Input id="city" autoComplete="address-level2" aria-invalid={addressError("city") ? true : undefined} aria-describedby={describe("city", !!addressError("city"))} {...register("shippingAddress.city")} />
            </Field>
            <Field label="PIN code" htmlFor="postalCode" error={addressError("postalCode")}>
              <Input id="postalCode" inputMode="numeric" autoComplete="postal-code" maxLength={6} aria-invalid={addressError("postalCode") ? true : undefined} aria-describedby={describe("postalCode", !!addressError("postalCode"))} {...register("shippingAddress.postalCode")} />
            </Field>
            <Field label="State" htmlFor="state" error={addressError("state")} className="sm:col-span-2">
              <select
                id="state"
                autoComplete="address-level1"
                defaultValue=""
                aria-invalid={addressError("state") ? true : undefined}
                aria-describedby={describe("state", !!addressError("state"))}
                className={cn(
                  "h-11 w-full border border-candle-border bg-candle-canvas px-4 text-sm transition-colors hover:border-candle-muted/50 focus-visible:border-candle-primary",
                  addressError("state") && "border-destructive",
                )}
                {...register("shippingAddress.state")}
              >
                <option value="" disabled>
                  Choose a state
                </option>
                {INDIAN_STATES.map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <Field label="Delivery note (optional)" htmlFor="notes" error={errors.notes?.message} className="mt-4">
            <textarea
              id="notes"
              rows={3}
              maxLength={500}
              className="w-full border border-candle-border bg-candle-canvas px-4 py-3 text-sm transition-colors hover:border-candle-muted/50 focus-visible:border-candle-primary"
              {...register("notes")}
            />
          </Field>

          {isSignedIn && (
            <label className="mt-4 flex min-h-touch cursor-pointer items-center gap-3 text-sm">
              <input type="checkbox" className="size-4 accent-candle-primary" {...register("saveAddress")} />
              Save this address to my account
            </label>
          )}
        </section>

        <section aria-labelledby="payment-heading">
          <h2 id="payment-heading" className="font-display text-2xl">
            Payment
          </h2>
          <div role="radiogroup" aria-labelledby="payment-heading" className="mt-4 space-y-2">
            {providers.map((option) => (
              <label
                key={option}
                className={cn(
                  "flex min-h-touch cursor-pointer items-center gap-3 border px-4 py-3 transition-colors",
                  provider === option ? "border-candle-primary bg-candle-surface" : "border-candle-border hover:border-candle-muted",
                )}
              >
                <input
                  type="radio"
                  name="paymentProvider"
                  value={option}
                  checked={provider === option}
                  onChange={() => setProvider(option)}
                  className="size-4 accent-candle-primary"
                />
                <span>
                  <span className="block text-sm">{PROVIDER_LABELS[option].title}</span>
                  <span className="block text-xs text-candle-muted">{PROVIDER_LABELS[option].hint}</span>
                </span>
              </label>
            ))}
          </div>
        </section>
      </div>

      <aside aria-label="Order summary" className="space-y-6 border border-candle-border bg-candle-surface p-6 lg:sticky lg:top-28">
        <h2 className="font-display text-2xl">Order summary</h2>
        <ul className="divide-y divide-candle-border">
          {items.map((item) => (
            <li key={item.variantId} className="flex gap-4 py-4 first:pt-0">
              <div className="relative size-16 shrink-0 bg-candle-surface-hover">
                {item.image ? (
                  <Image src={item.image} alt="" fill sizes="64px" className="object-cover" />
                ) : (
                  <Flame className="absolute inset-0 m-auto size-5 text-candle-accent/60" strokeWidth={1} aria-hidden="true" />
                )}
                <span className="absolute -right-2 -top-2 inline-flex size-5 items-center justify-center rounded-full bg-candle-primary text-[0.6875rem] text-candle-canvas">
                  <span className="sr-only">Quantity </span>
                  {item.quantity}
                </span>
              </div>
              <div className="min-w-0 flex-1 text-sm">
                <p className="font-display text-base leading-tight">{item.productTitle}</p>
                <p className="text-candle-muted">{item.variantTitle}</p>
              </div>
              <p className="text-sm">{formatPrice(item.priceInCents * item.quantity, { compact: true })}</p>
            </li>
          ))}
        </ul>

        <ShippingMeter totals={totals} />
        <CouponBox subtotalInCents={totals.subtotalInCents} />

        <dl className="space-y-2 border-t border-candle-border pt-5 text-sm">
          <div className="flex justify-between">
            <dt className="text-candle-muted">Subtotal</dt>
            <dd>{formatPrice(totals.subtotalInCents, { compact: true })}</dd>
          </div>
          {totals.discountInCents > 0 && coupon && (
            <div className="flex justify-between">
              <dt className="text-candle-muted">Code {coupon.code}</dt>
              <dd>−{formatPrice(totals.discountInCents, { compact: true })}</dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt className="text-candle-muted">Shipping</dt>
            <dd>{totals.shippingInCents === 0 ? "Free" : formatPrice(totals.shippingInCents, { compact: true })}</dd>
          </div>
          <div className="flex justify-between border-t border-candle-border pt-3 text-base font-medium">
            <dt>Total</dt>
            <dd>{formatPrice(totals.totalInCents, { compact: true })}</dd>
          </div>
        </dl>

        <Button type="submit" size="lg" fullWidth loading={busy} disabled={!provider}>
          {busy ? "Processing" : `Pay ${formatPrice(totals.totalInCents, { compact: true })}`}
        </Button>
        <p className="text-center text-xs text-candle-muted">
          Prices and stock are confirmed again when you pay.{" "}
          <Link href="/cart" className="underline underline-offset-4">
            Edit cart
          </Link>
        </p>
      </aside>
    </form>
  );
}
