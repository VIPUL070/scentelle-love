import type { Metadata } from "next";

import { PolicyPage, PolicySection } from "@/components/store/policy-page";
import { siteConfig } from "@/lib/config";

export const metadata: Metadata = {
  title: "Contact us",
  description: `How to reach ${siteConfig.name}.`,
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  const { legalName, businessAddress } = siteConfig.policies;
  return (
    <PolicyPage title="Contact us" intro="Questions about an order, a candle or anything else? Write to us.">
      <PolicySection title="Email">
        <p>
          <a href={`mailto:${siteConfig.supportEmail}`}>{siteConfig.supportEmail}</a>
        </p>
        <p>Please include your order number if your question is about an order.</p>
      </PolicySection>
      {businessAddress && (
        <PolicySection title="Business details">
          <p>{legalName}</p>
          <address className="whitespace-pre-line not-italic">{businessAddress}</address>
        </PolicySection>
      )}
    </PolicyPage>
  );
}
