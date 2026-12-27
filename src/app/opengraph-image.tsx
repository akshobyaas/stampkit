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
            gap: "16px",
            marginBottom: "28px",
            fontSize: "34px",
            fontWeight: 800,
          }}
        >
          <div
            style={{
              width: "54px",
              height: "54px",
              borderRadius: "12px",
              background: "#B81104",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg width="42" height="42" viewBox="0 0 28 28" fill="none">
              <path
                d="M11 8.5a3 3 0 1 1 6 0c0 1.4-.9 2.3-1.2 3.7l-.3 1.8h-3l-.3-1.8C11.9 10.8 11 9.9 11 8.5Z"
                fill="#FFFFFF"
              />
              <rect x="7" y="14.5" width="14" height="3.2" rx="1" fill="#FFFFFF" />
              <rect
                x="6"
                y="19"
                width="16"
                height="2.4"
                rx="1"
                fill="#FFFFFF"
                fillOpacity="0.72"
              />
            </svg>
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
          Scan by QR or NFC · Print 300 DPI sheets · Built by Akshobya
        </div>
      </div>
    ),
    { ...size }
  );
}
