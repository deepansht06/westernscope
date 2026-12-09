import type { MetadataRoute } from "next";
import { listCourseCodes } from "@/lib/courses";
import { codeToSlug } from "@/lib/slug";
import { SITE_URL as BASE_URL } from "@/lib/site";

// Build the sitemap once and serve that copy, rebuilding at most once a day.
// Crawlers fetch sitemaps often, and rebuilding it on every request used
// several MB of the database's monthly data allowance each time.
export const revalidate = 86400;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let codes: string[] = [];
  try {
    codes = await listCourseCodes();
  } catch (err) {
    // Database unreachable: list just the fixed pages for now rather than
    // failing the build. Search engines don't drop pages that are missing
    // from one copy of a sitemap.
    console.error("[sitemap] couldn't load course codes:", err);
  }
  const now = new Date();

  return [
    { url: BASE_URL, lastModified: now, changeFrequency: "daily", priority: 1 },
    {
      url: `${BASE_URL}/courses`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/about`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${BASE_URL}/privacy`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${BASE_URL}/credits`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.2,
    },
    ...codes.map((code) => ({
      url: `${BASE_URL}/courses/${codeToSlug(code)}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
