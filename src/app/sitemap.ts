import type { MetadataRoute } from "next";
import { lessons } from "@/lib/lessons";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${siteUrl}/scan`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${siteUrl}/learn`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${siteUrl}/rescue`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${siteUrl}/alerts`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${siteUrl}/domains`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${siteUrl}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.4 },
    { url: `${siteUrl}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];

  const lessonRoutes: MetadataRoute.Sitemap = lessons.map((lesson) => ({
    url: `${siteUrl}/learn/${lesson.slug}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.6,
  }));

  return [...staticRoutes, ...lessonRoutes];
}
