import fs from "fs";
import path from "path";
import { ImageResponse } from "next/og";

export const alt = "StampKit — Digital QR & Printable Loyalty Cards";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  const wmBuf = fs.readFileSync(
    path.join(process.cwd(), "public", "images", "stampkit-wordmark.png")
  );
  const wmDataUrl = `data:image/png;base64,${wmBuf.toString("base64")}`;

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
        <img
          src={wmDataUrl}
          width={420}
          height={330}
          alt="StampKit"
          style={{ width: "420px", height: "330px", objectFit: "contain" }}
        />

        <div
          style={{
            marginTop: "24px",
            background: "#FFFFFF",
            border: "4px solid #141615",
            padding: "16px 36px",
            fontSize: "28px",
            fontWeight: 700,
            display: "flex",
            alignItems: "center",
            gap: "12px",
          }}
        >
          <span>Scan by QR or NFC</span>
          <span style={{ color: "#B81104" }}>•</span>
          <span>Print 300 DPI sheets</span>
          <span style={{ color: "#B81104" }}>•</span>
          <span>Built by Akshobya</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
