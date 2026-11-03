import { z } from "zod";

import { INDIAN_STATES } from "@/lib/india";
import { cartLinesSchema } from "@/lib/validations/cart";
import { optionalText } from "@/lib/validations/common";

/**
 * Indian mobile number: accepts "98765 43210", "+91-98765-43210", "09876543210" and
 * normalises to the bare 10 digits so what we store (and send to the courier) is consistent.
 */
export const phoneSchema = z
  .string()
  .trim()
  .min(1, "Phone number is required.")
  .transform((value) => value.replace(/[\s\-().]/g, ""))
  .refine((value) => /^(?:\+91|91|0)?[6-9]\d{9}$/.test(value), "Enter a valid 10-digit mobile number.")
  .transform((value) => value.slice(-10));

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Email is required.")
  .max(254, "That email address is too long.")
  .email("Enter a valid email address.");

/**
 * Shipping address. The store currently ships within India only (INR / Razorpay), so `country`
 * is pinned to "IN": widen this together with the shipping-rate logic if you expand.
 * The form should initialise `country` to "IN".
 */
export const addressSchema = z.object({
  fullName: z.string().trim().min(2, "Enter the recipient's full name.").max(100),
  phone: phoneSchema,
  street: z.string().trim().min(5, "Enter the street address.").max(200),
  apartment: optionalText(100),
  city: z.string().trim().min(2, "Enter the city.").max(80),
  state: z.enum(INDIAN_STATES, { errorMap: () => ({ message: "Choose a state." }) }),
  postalCode: z
    .string()
    .trim()
    .regex(/^[1-9]\d{5}$/, "Enter a valid 6-digit PIN code."),
  country: z.literal("IN"),
});

export const PAYMENT_PROVIDERS = ["RAZORPAY", "STRIPE"] as const;
export const paymentProviderSchema = z.enum(PAYMENT_PROVIDERS);

/**
 * Payload for the "create order / initiate payment" Server Action.
 * Used for both guest and signed-in checkout: email + phone are always required (receipts,
 * courier contact); signed-in customers simply get them pre-filled from their account.
 */
export const checkoutSchema = z.object({
  items: cartLinesSchema,
  email: emailSchema,
  shippingAddress: addressSchema,
  /** Signed-in customers only; ignored for guests. */
  saveAddress: z.boolean().optional(),
  couponCode: z
    .string()
    .trim()
    .toUpperCase()
    .max(40)
    .optional()
    .transform((value) => (value ? value : undefined)),
  paymentProvider: paymentProviderSchema,
  notes: optionalText(500),
});

export type AddressInput = z.infer<typeof addressSchema>;
export type AddressFormInput = z.input<typeof addressSchema>;
export type CheckoutInput = z.infer<typeof checkoutSchema>;
export type CheckoutFormInput = z.input<typeof checkoutSchema>;
export type PaymentProvider = z.infer<typeof paymentProviderSchema>;
