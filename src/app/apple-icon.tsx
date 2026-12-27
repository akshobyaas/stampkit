import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#B81104",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: "38px",
        }}
      >
        <svg
          width="136"
          height="136"
          viewBox="0 0 28 28"
          fill="none"
        >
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
    ),
    { ...size }
  );
}
