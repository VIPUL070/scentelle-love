import { ImageResponse } from "next/og";

import { siteConfig } from "@/lib/config";

export const alt = `${siteConfig.name}: ${siteConfig.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Default social-share card, drawn in the store's colours. Pages with their own image (products) override it. */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "0 96px",
          background: "#FDFBF7",
          color: "#2B2623",
          fontFamily: "Georgia, serif",
        }}
      >
        <div style={{ width: 72, height: 4, background: "#C49A6C", marginBottom: 40 }} />
        <div style={{ fontSize: 112, lineHeight: 1.05 }}>{siteConfig.name}</div>
        <div style={{ fontSize: 40, marginTop: 28, color: "#786F66" }}>{siteConfig.tagline}</div>
      </div>
    ),
    size,
  );
}
