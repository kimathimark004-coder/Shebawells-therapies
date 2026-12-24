import type { MetadataRoute } from "next";
import { getSiteUrl, isProductionIndexing } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();
  if (!isProductionIndexing()) {
    return {
      rules: { userAgent: "*", disallow: "/" },
      sitemap: `${siteUrl}/sitemap.xml`,
    };
  }
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/admin/", "/booking/confirmation", "/review", "/review/"],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
