import type { MetadataRoute } from "next";
import { visibleServiceSlugs, type PageResult, type PublicJournalPost } from "@sheba/shared";
import { getSiteUrl } from "@/lib/seo";
import { apiGet } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const now = new Date();
  const baseRoutes = ["", "/about", "/services", "/booking", "/contact", "/journal"];
  const serviceRoutes = visibleServiceSlugs(false).map((slug) => `/services/${slug}`);
  let journalRoutes: string[];
  try {
    const result = await apiGet<PageResult<PublicJournalPost>>("/journal?page=1&pageSize=50");
    journalRoutes = result.items.map((post) => `/journal/${post.slug}`);
  } catch {
    journalRoutes = [];
  }
  return [...baseRoutes, ...serviceRoutes, ...journalRoutes].map((route) => ({
    url: `${siteUrl}${route}`,
    lastModified: now,
    changeFrequency: route === "" ? "weekly" : "monthly",
    priority: route === "" ? 1 : route === "/booking" || route === "/services" ? 0.9 : 0.7,
  }));
}
