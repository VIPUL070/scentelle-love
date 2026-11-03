import { Button, Section, Text } from "@react-email/components";

import { EmailShell, mail } from "@/emails/email-shell";

export interface OrderShippedProps {
  customerName: string;
  orderNumber: string;
  carrierName: string;
  trackingNumber: string;
  orderUrl: string;
}

export default function OrderShippedEmail({ customerName, orderNumber, carrierName, trackingNumber, orderUrl }: OrderShippedProps) {
  return (
    <EmailShell preview={`Order ${orderNumber} is on its way`}>
      <Text style={{ fontFamily: mail.serif, fontSize: "30px", lineHeight: "36px", margin: "0 0 12px" }}>Your order is on its way, {customerName}.</Text>
      <Text style={{ fontSize: "15px", lineHeight: "24px", margin: "0 0 20px", color: mail.muted }}>
        Order <strong style={{ color: mail.primary }}>{orderNumber}</strong> has been handed to the courier.
      </Text>
      <Section style={{ backgroundColor: mail.surface, padding: "16px 20px", margin: "0 0 24px" }}>
        <Text style={{ fontSize: "13px", color: mail.muted, margin: "0 0 2px" }}>Courier</Text>
        <Text style={{ fontSize: "15px", margin: "0 0 12px" }}>{carrierName}</Text>
        <Text style={{ fontSize: "13px", color: mail.muted, margin: "0 0 2px" }}>Tracking number</Text>
        <Text style={{ fontSize: "15px", margin: 0, fontWeight: 600 }}>{trackingNumber}</Text>
      </Section>
      <Button href={orderUrl} style={{ backgroundColor: mail.primary, color: mail.canvas, fontSize: "12px", letterSpacing: "0.18em", textTransform: "uppercase", padding: "14px 24px" }}>
        View your order
      </Button>
    </EmailShell>
  );
}
