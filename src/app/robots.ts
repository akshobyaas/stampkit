import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    "https://stampkit-one.vercel.app";

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/templates", "/builder", "/login", "/privacy", "/terms"],
        disallow: ["/api/", "/dashboard/", "/card/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
