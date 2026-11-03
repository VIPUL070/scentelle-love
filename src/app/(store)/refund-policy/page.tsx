import type { Metadata } from "next";

import { PolicyPage, PolicySection } from "@/components/store/policy-page";
import { siteConfig } from "@/lib/config";

export const metadata: Metadata = {
  title: "Returns, cancellations and refunds",
  description: "How to cancel an order, report a problem, and how refunds are paid.",
  alternates: { canonical: "/refund-policy" },
};

export default function RefundPolicyPage() {
  const { claimWindowDays, refundWindow } = siteConfig.policies;
  const mail = <a href={`mailto:${siteConfig.supportEmail}`}>{siteConfig.supportEmail}</a>;
  return (
    <PolicyPage title="Returns, cancellations and refunds">
      <PolicySection title="Cancelling an order">
        <p>
          You can cancel an order until it has shipped. Write to {mail} with your order number as soon as possible. If an order is
          unpaid, it is cancelled automatically when the payment isn't completed in time, and you aren't charged.
        </p>
      </PolicySection>
      <PolicySection title="Damaged, defective or wrong items">
        <p>
          Candles are made to be burned, so we don't accept returns of items that were simply not to your taste. If your candle arrives
          damaged, defective, or isn't what you ordered, write to {mail} within {claimWindowDays} days of delivery with your order
          number and clear photos of the item and the packaging. We will replace the item or refund it.
        </p>
      </PolicySection>
      <PolicySection title="How refunds are paid">
        <p>
          Approved refunds go back to the original payment method. Once we issue a refund, it usually reaches your account within{" "}
          {refundWindow}, depending on your bank or card issuer.
        </p>
      </PolicySection>
      <PolicySection title="If we can't fill your order">
        <p>
          If an item sells out while your payment is being processed, we cancel the order and refund the full amount to the original
          payment method.
        </p>
      </PolicySection>
    </PolicyPage>
  );
}
