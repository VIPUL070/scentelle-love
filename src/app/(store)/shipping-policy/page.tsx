import type { Metadata } from "next";
import Link from "next/link";

import { PolicyPage, PolicySection } from "@/components/store/policy-page";
import { siteConfig } from "@/lib/config";
import { formatPrice } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Shipping policy",
  description: "Where we deliver, what shipping costs, and how long orders take.",
  alternates: { canonical: "/shipping-policy" },
};

export default function ShippingPolicyPage() {
  const { dispatchWindow, deliveryWindow } = siteConfig.policies;
  return (
    <PolicyPage title="Shipping policy" intro={`How ${siteConfig.name} orders reach you.`}>
      <PolicySection title="Where we deliver">
        <p>We currently deliver within India only. You enter a delivery address with a PIN code at checkout.</p>
      </PolicySection>
      <PolicySection title="Shipping cost">
        <p>
          Shipping is {formatPrice(siteConfig.flatShippingInCents, { compact: true })} per order. Orders of{" "}
          {formatPrice(siteConfig.freeShippingThresholdInCents, { compact: true })} or more ship free. The amount is
          calculated after any discount code and shown at checkout before you pay.
        </p>
      </PolicySection>
      <PolicySection title="Dispatch and delivery">
        <ul>
          <li>Paid orders are dispatched {dispatchWindow}.</li>
          <li>Delivery usually takes {deliveryWindow} after dispatch, depending on your location.</li>
          <li>You receive an email with the courier name and tracking number when your order ships.</li>
        </ul>
        <p>These are estimates. Courier delays, weather and public holidays can add time.</p>
      </PolicySection>
      <PolicySection title="Damaged or missing parcels">
        <p>
          If your parcel arrives damaged or doesn't arrive, write to <a href={`mailto:${siteConfig.supportEmail}`}>{siteConfig.supportEmail}</a> with
          your order number. Our <Link href="/refund-policy">returns and refunds policy</Link> explains what happens next.
        </p>
      </PolicySection>
    </PolicyPage>
  );
}
