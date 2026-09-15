import { ImageResponse } from "next/og";
import { siteName, tagline } from "@/lib/site";

export const alt = `${siteName} — Portfolio`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "72px",
          background: "#f4ead8",
          color: "#1c1610",
          fontFamily: "Times New Roman, serif",
        }}
      >
        <div
          style={{
            fontSize: "18px",
            letterSpacing: "0.28em",
            textTransform: "uppercase",
            color: "#9b1c1c",
            marginBottom: "24px",
          }}
        >
          {siteName.toUpperCase()}
        </div>
        <div
          style={{
            fontSize: "58px",
            fontWeight: 700,
            lineHeight: 1.05,
            maxWidth: "920px",
          }}
        >
          Building intelligent systems for the real world.
        </div>
        <div style={{ marginTop: "28px", fontSize: "24px", color: "#5c5348" }}>
          {tagline}
        </div>
        <div style={{ marginTop: "16px", fontSize: "18px", color: "#5c5348" }}>
          {`${siteName} · Cornell ’28`}
        </div>
      </div>
    ),
    { ...size }
  );
}
