import type { Metadata } from "next";

import { PolicyPage, PolicySection } from "@/components/store/policy-page";
import { siteConfig } from "@/lib/config";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "What personal information we collect, why, and who handles it.",
  alternates: { canonical: "/privacy-policy" },
};

export default function PrivacyPolicyPage() {
  const mail = <a href={`mailto:${siteConfig.supportEmail}`}>{siteConfig.supportEmail}</a>;
  return (
    <PolicyPage title="Privacy policy" intro={`How ${siteConfig.policies.legalName} handles your personal information.`}>
      <PolicySection title="What we collect">
        <ul>
          <li>When you order: your name, email address, phone number, delivery address and the items you bought.</li>
          <li>When you create an account: your email address and name, through our sign-in provider.</li>
          <li>When you subscribe to our newsletter: your email address.</li>
          <li>Your cart is saved in your own browser so it is still there when you come back.</li>
        </ul>
        <p>We never see or store your full card number, UPI details or bank credentials. Those go directly to the payment provider.</p>
      </PolicySection>
      <PolicySection title="How we use it">
        <ul>
          <li>To process, pack, ship and support your order, and to email you a confirmation and tracking details.</li>
          <li>To keep records that tax and accounting law require.</li>
          <li>To send the newsletter, only if you subscribed to it.</li>
        </ul>
      </PolicySection>
      <PolicySection title="Who handles it for us">
        <p>We use these services to run the store, and they process your information on our behalf:</p>
        <ul>
          <li>Razorpay and Stripe: payments.</li>
          <li>Clerk: sign-in and accounts.</li>
          <li>Resend: order and shipping emails.</li>
          <li>A managed PostgreSQL database and our hosting provider: storing orders and serving the site.</li>
          <li>Courier partners: they receive your name, phone number and address to deliver your parcel.</li>
        </ul>
        <p>We don't sell your personal information.</p>
      </PolicySection>
      <PolicySection title="Your choices">
        <p>
          You can ask us to show, correct or delete the personal information we hold about you, and you can unsubscribe from the
          newsletter at any time. Write to {mail}. We may need to keep some order records for as long as the law requires.
        </p>
      </PolicySection>
      <PolicySection title="Contact">
        <p>Questions about this policy: {mail}.</p>
      </PolicySection>
    </PolicyPage>
  );
}
