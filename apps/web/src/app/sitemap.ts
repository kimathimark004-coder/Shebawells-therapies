import type { MetadataRoute } from "next";
import { approvedJournalSlugs, visibleServiceSlugs } from "@sheba/shared";
import { getSiteUrl } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();
  const now = new Date();
  const baseRoutes = ["", "/about", "/services", "/booking", "/contact"];
  const serviceRoutes = visibleServiceSlugs(false).map((slug) => `/services/${slug}`);
  const journalSlugs = approvedJournalSlugs();
  const journalRoutes = journalSlugs.length > 0
    ? ["/journal", ...journalSlugs.map((slug) => `/journal/${slug}`)]
    : [];

  return [...baseRoutes, ...serviceRoutes, ...journalRoutes].map((route) => ({
    url: `${siteUrl}${route}`,
    lastModified: now,
    changeFrequency: route === "" ? "weekly" : "monthly",
    priority: route === "" ? 1 : route === "/booking" || route === "/services" ? 0.9 : 0.7,
  }));
}
