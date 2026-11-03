import { Body, Container, Head, Hr, Html, Link, Preview, Section, Text } from "@react-email/components";

import { siteConfig } from "@/lib/config";

/** Brand colours as literal values: email clients don't understand CSS variables or Tailwind. */
export const mail = {
  canvas: "#FDFBF7",
  surface: "#F5EFEB",
  border: "#E8DFD8",
  primary: "#2B2623",
  muted: "#786F66",
  accent: "#A87E52",
  serif: "Georgia, 'Times New Roman', serif",
  sans: "-apple-system, 'Segoe UI', Helvetica, Arial, sans-serif",
} as const;

export function EmailShell({ preview, children }: { preview: string; children: React.ReactNode }) {
  return (
    <Html lang="en">
      <Head />
      <Preview>{preview}</Preview>
      <Body style={{ backgroundColor: mail.surface, margin: 0, padding: "24px 0", fontFamily: mail.sans, color: mail.primary }}>
        <Container style={{ backgroundColor: mail.canvas, maxWidth: "560px", margin: "0 auto", padding: "32px" }}>
          <Text style={{ fontFamily: mail.serif, fontSize: "26px", margin: "0 0 24px", letterSpacing: "0.01em" }}>{siteConfig.name}</Text>
          {children}
          <Hr style={{ borderColor: mail.border, margin: "32px 0 16px" }} />
          <Section>
            <Text style={{ fontSize: "12px", lineHeight: "18px", color: mail.muted, margin: 0 }}>
              Questions about your order? Write to{" "}
              <Link href={`mailto:${siteConfig.supportEmail}`} style={{ color: mail.muted }}>
                {siteConfig.supportEmail}
              </Link>
              .
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
