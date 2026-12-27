import type { MetadataRoute } from "next";
import { fetchPublicSitemapSlugs } from "@/lib/supabase/publicServer";

const BASE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
  "https://accountabilitty.netlify.app";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { incidents, entities } = await fetchPublicSitemapSlugs();

  const staticRoutes: MetadataRoute.Sitemap = [
    "",
    "/incidents",
    "/entities",
    "/dispute",
    "/about",
    "/editorial-standards",
    "/disclaimer",
    "/terms",
    "/privacy",
    "/contact",
  ].map((path) => ({
    url: `${BASE_URL}${path}`,
    lastModified: new Date(),
    changeFrequency: path === "" || path === "/incidents" ? "daily" : "weekly",
    priority: path === "" ? 1.0 : path === "/incidents" ? 0.9 : 0.7,
  }));

  const incidentRoutes: MetadataRoute.Sitemap = incidents.map((i) => ({
    url: `${BASE_URL}/incidents/${i.slug}`,
    lastModified: new Date(i.updatedAt),
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  const entityRoutes: MetadataRoute.Sitemap = entities.map((e) => ({
    url: `${BASE_URL}/entities/${e.slug}`,
    lastModified: new Date(e.updatedAt),
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [...staticRoutes, ...incidentRoutes, ...entityRoutes];
}
