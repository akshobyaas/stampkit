import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "StampKit",
    short_name: "StampKit",
    description:
      "Digital QR and printable loyalty cards for independent businesses.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#f6f7f6",
    theme_color: "#14533d",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
