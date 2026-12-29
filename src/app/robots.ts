import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    "https://stampkit-one.vercel.app";

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/templates", "/builder", "/support", "/login", "/privacy", "/terms"],
        disallow: ["/api/", "/dashboard/", "/card/", "/admin", "/account"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
