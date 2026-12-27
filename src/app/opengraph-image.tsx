import { ImageResponse } from "next/og";

export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#E1E7E7",
          color: "#141615",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "56px",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "14px",
            marginBottom: "28px",
            fontSize: "30px",
            fontWeight: 700,
          }}
        >
          <div
            style={{
              width: "44px",
              height: "44px",
              borderRadius: "10px",
              background: "#14533D",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#FFFFFF",
              fontSize: "24px",
              fontWeight: 800,
            }}
          >
            S
          </div>
          <span>StampKit</span>
        </div>

        <div
          style={{
            fontSize: "112px",
            fontWeight: 800,
            lineHeight: 0.9,
            letterSpacing: "-0.04em",
            textAlign: "center",
            textTransform: "uppercase",
          }}
        >
          LOYALTY CARDS
        </div>

        <div
          style={{
            marginTop: "32px",
            background: "#FFFFFF",
            border: "3px solid #141615",
            padding: "14px 32px",
            fontSize: "28px",
            fontWeight: 700,
          }}
        >
          Scan by QR · Print 300 DPI sheets · Built by Akshobya
        </div>
      </div>
    ),
    { ...size }
  );
}
