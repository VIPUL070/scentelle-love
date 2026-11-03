import { Button, Column, Hr, Img, Row, Section, Text } from "@react-email/components";

import { EmailShell, mail } from "@/emails/email-shell";
import { formatPrice } from "@/lib/utils";

export interface EmailOrderItem {
  title: string;
  variantTitle: string;
  quantity: number;
  lineTotalInCents: number;
  /** Absolute https URL of a raster image, or null (SVG and relative URLs don't render in mail clients). */
  imageUrl: string | null;
}

export interface OrderConfirmationProps {
  customerName: string;
  orderNumber: string;
  items: EmailOrderItem[];
  subtotalInCents: number;
  discountInCents: number;
  shippingInCents: number;
  totalInCents: number;
  shippingAddressLines: string[];
  orderUrl: string;
}

const label = { fontSize: "13px", color: mail.muted, margin: "0 0 2px" } as const;
const money = (value: number) => formatPrice(value, { compact: true });

function TotalRow({ name, value, strong = false }: { name: string; value: string; strong?: boolean }) {
  return (
    <Row>
      <Column>
        <Text style={{ fontSize: strong ? "16px" : "14px", margin: "4px 0", color: strong ? mail.primary : mail.muted, fontWeight: strong ? 600 : 400 }}>{name}</Text>
      </Column>
      <Column align="right">
        <Text style={{ fontSize: strong ? "16px" : "14px", margin: "4px 0", fontWeight: strong ? 600 : 400 }}>{value}</Text>
      </Column>
    </Row>
  );
}

export default function OrderConfirmationEmail(props: OrderConfirmationProps) {
  return (
    <EmailShell preview={`Order ${props.orderNumber} is confirmed`}>
      <Text style={{ fontFamily: mail.serif, fontSize: "30px", lineHeight: "36px", margin: "0 0 12px" }}>Thank you, {props.customerName}.</Text>
      <Text style={{ fontSize: "15px", lineHeight: "24px", margin: "0 0 24px", color: mail.muted }}>
        Your order <strong style={{ color: mail.primary }}>{props.orderNumber}</strong> is confirmed and we're getting it ready. We'll email you again when it ships.
      </Text>

      {props.items.map((item) => (
        <Section key={`${item.title}-${item.variantTitle}`} style={{ marginBottom: "12px" }}>
          <Row>
            {item.imageUrl && (
              <Column style={{ width: "72px", verticalAlign: "top" }}>
                <Img src={item.imageUrl} alt="" width="64" height="80" style={{ objectFit: "cover" }} />
              </Column>
            )}
            <Column style={{ verticalAlign: "top" }}>
              <Text style={{ fontFamily: mail.serif, fontSize: "18px", margin: "0" }}>{item.title}</Text>
              <Text style={{ fontSize: "13px", color: mail.muted, margin: "2px 0 0" }}>
                {item.variantTitle} · Qty {item.quantity}
              </Text>
            </Column>
            <Column align="right" style={{ verticalAlign: "top" }}>
              <Text style={{ fontSize: "14px", margin: 0 }}>{money(item.lineTotalInCents)}</Text>
            </Column>
          </Row>
        </Section>
      ))}

      <Hr style={{ borderColor: mail.border, margin: "20px 0 12px" }} />
      <TotalRow name="Subtotal" value={money(props.subtotalInCents)} />
      {props.discountInCents > 0 && <TotalRow name="Discount" value={`−${money(props.discountInCents)}`} />}
      <TotalRow name="Shipping" value={props.shippingInCents === 0 ? "Free" : money(props.shippingInCents)} />
      <TotalRow name="Total" value={money(props.totalInCents)} strong />

      <Section style={{ margin: "28px 0 8px" }}>
        <Text style={label}>Shipping to</Text>
        {props.shippingAddressLines.map((line) => (
          <Text key={line} style={{ fontSize: "14px", lineHeight: "20px", margin: 0 }}>
            {line}
          </Text>
        ))}
      </Section>

      <Section style={{ margin: "24px 0 0" }}>
        <Button href={props.orderUrl} style={{ backgroundColor: mail.primary, color: mail.canvas, fontSize: "12px", letterSpacing: "0.18em", textTransform: "uppercase", padding: "14px 24px" }}>
          View your order
        </Button>
      </Section>
    </EmailShell>
  );
}
