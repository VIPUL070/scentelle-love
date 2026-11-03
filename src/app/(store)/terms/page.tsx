import type { Metadata } from "next";
import Link from "next/link";

import { PolicyPage, PolicySection } from "@/components/store/policy-page";
import { siteConfig } from "@/lib/config";

export const metadata: Metadata = {
  title: "Terms and conditions",
  description: "The terms that apply when you buy from us.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  const mail = <a href={`mailto:${siteConfig.supportEmail}`}>{siteConfig.supportEmail}</a>;
  return (
    <PolicyPage title="Terms and conditions" intro={`These terms apply to purchases from ${siteConfig.name}, operated by ${siteConfig.policies.legalName}.`}>
      <PolicySection title="Orders">
        <p>
          An order is confirmed when your payment succeeds and you receive our confirmation email. We may cancel an order, and refund
          it in full, if an item is unavailable or a price was shown in error.
        </p>
      </PolicySection>
      <PolicySection title="Prices and payment">
        <p>
          Prices are in Indian rupees. Shipping and any discount are shown at checkout before you pay. Payments are processed by our
          payment providers; we don't see your card or bank details.
        </p>
      </PolicySection>
      <PolicySection title="Discount codes">
        <p>
          Each code has its own conditions, such as a minimum order value, an expiry date or a limited number of uses. A code that
          doesn't meet its conditions won't apply at checkout.
        </p>
      </PolicySection>
      <PolicySection title="Using candles safely">
        <p>
          Never leave a burning candle unattended, keep it away from children, pets and anything flammable, and follow our{" "}
          <Link href="/candle-care">candle care guide</Link>. We aren't responsible for damage caused by misuse.
        </p>
      </PolicySection>
      <PolicySection title="Shipping, returns and refunds">
        <p>
          See our <Link href="/shipping-policy">shipping policy</Link> and <Link href="/refund-policy">returns and refunds policy</Link>.
        </p>
      </PolicySection>
      <PolicySection title="Our content">
        <p>The text, photos and designs on this site belong to us or our licensors. Please don't copy them without permission.</p>
      </PolicySection>
      <PolicySection title="Changes and contact">
        <p>We may update these terms; the date at the top shows when they last changed. Questions: {mail}.</p>
      </PolicySection>
    </PolicyPage>
  );
}
