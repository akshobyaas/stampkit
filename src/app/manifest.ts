import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "StampKit",
    short_name: "StampKit",
    description:
      "Digital QR and printable loyalty cards for independent businesses.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#e1e7e7",
    theme_color: "#b81104",
    icons: [
      {
        src: "/images/stampkit-icon.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
