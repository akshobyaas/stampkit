import fs from "fs";
import path from "path";
import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};
export const contentType = "image/png";

export default function AppleIcon() {
  const iconBuf = fs.readFileSync(
    path.join(process.cwd(), "public", "images", "stampkit-icon.png")
  );
  const iconDataUrl = `data:image/png;base64,${iconBuf.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#B81104",
          borderRadius: "38px",
          overflow: "hidden",
        }}
      >
        <img
          src={iconDataUrl}
          width={180}
          height={180}
          alt="StampKit"
          style={{ width: "180px", height: "180px", objectFit: "cover" }}
        />
      </div>
    ),
    { ...size }
  );
}
