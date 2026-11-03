"use client";

/** Browser side of Razorpay Checkout: load the script once and open the payment popup. */

export interface RazorpaySuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayOptions {
  key: string;
  order_id: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  prefill: { name: string; email: string; contact: string };
  theme: { color: string };
  handler: (response: RazorpaySuccessResponse) => void;
  modal: { ondismiss: () => void; confirm_close: boolean };
}

interface RazorpayInstance {
  open: () => void;
  on: (event: "payment.failed", callback: (response: { error: { description?: string } }) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

const SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";
let scriptPromise: Promise<void> | null = null;

export function loadRazorpayScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("Razorpay can only load in the browser."));
  if (window.Razorpay) return Promise.resolve();
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null; // allow a retry
      script.remove();
      reject(new Error("Couldn't load the payment window."));
    };
    document.body.appendChild(script);
  });
  return scriptPromise;
}

export interface OpenRazorpayParams {
  keyId: string;
  gatewayOrderId: string;
  amountInCents: number;
  currency: string;
  name: string;
  description: string;
  prefill: { name: string; email: string; contact: string };
  onSuccess: (response: RazorpaySuccessResponse) => void;
  onDismiss: () => void;
  onFailure: (message: string) => void;
}

export async function openRazorpay(params: OpenRazorpayParams): Promise<void> {
  await loadRazorpayScript();
  const Razorpay = window.Razorpay;
  if (!Razorpay) throw new Error("Couldn't load the payment window.");

  const instance = new Razorpay({
    key: params.keyId,
    order_id: params.gatewayOrderId,
    amount: params.amountInCents,
    currency: params.currency,
    name: params.name,
    description: params.description,
    prefill: params.prefill,
    theme: { color: "#2B2623" },
    handler: params.onSuccess,
    modal: { ondismiss: params.onDismiss, confirm_close: true },
  });
  instance.on("payment.failed", (response) => params.onFailure(response.error.description ?? "The payment failed."));
  instance.open();
}
