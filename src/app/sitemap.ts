import { MetadataRoute } from "next";
import { getAllVillas } from "@/lib/villas";
import { blogPosts } from "@/lib/blog";

const BASE = "https://www.canaryvillas.com";
const LOCALES = ["de", "es", "fr", "nl", "it"];

// Villa landing pages. Only the localized ones have translated content + hreflang.
const LANDING_PAGES = [
  { slug: "beachfront-villas-fuerteventura", priority: 0.9, localized: false },
  { slug: "kitesurfing-accommodation-corralejo", priority: 0.85, localized: true },
  { slug: "corralejo-villas-with-private-pool", priority: 0.85, localized: true },
];

const SITE_LAUNCH = new Date("2025-01-01");
const VILLAS_UPDATED = new Date();
const BLOG_UPDATED = new Date(blogPosts.map((p) => p.date).sort().at(-1) ?? "2026-11-10");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const villas = await getAllVillas();

  const villaUrls = villas.flatMap((v) => [
    { url: `${BASE}/villas/${v.slug}`, lastModified: VILLAS_UPDATED, changeFrequency: "weekly" as const, priority: 0.9 },
    ...LOCALES.map((loc) => ({
      url: `${BASE}/${loc}/villas/${v.slug}`,
      lastModified: VILLAS_UPDATED,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ]);

  const blogUrls = blogPosts.flatMap((p) => [
    { url: `${BASE}/blog/${p.slug}`, lastModified: new Date(p.date), changeFrequency: "monthly" as const, priority: 0.7 },
    ...LOCALES.map((loc) => ({
      url: `${BASE}/${loc}/blog/${p.slug}`,
      lastModified: new Date(p.date),
      changeFrequency: "monthly" as const,
      priority: 0.65,
    })),
  ]);

  return [
    { url: BASE, lastModified: SITE_LAUNCH, changeFrequency: "daily", priority: 1 },
    ...LOCALES.map((loc) => ({ url: `${BASE}/${loc}`, lastModified: SITE_LAUNCH, changeFrequency: "daily" as const, priority: 0.9 })),
    { url: `${BASE}/villas`, lastModified: VILLAS_UPDATED, changeFrequency: "daily", priority: 0.95 },
    ...LOCALES.map((loc) => ({ url: `${BASE}/${loc}/villas`, lastModified: VILLAS_UPDATED, changeFrequency: "daily" as const, priority: 0.85 })),
    { url: `${BASE}/blog`, lastModified: BLOG_UPDATED, changeFrequency: "weekly", priority: 0.8 },
    ...LOCALES.map((loc) => ({ url: `${BASE}/${loc}/blog`, lastModified: BLOG_UPDATED, changeFrequency: "weekly" as const, priority: 0.75 })),
    ...LANDING_PAGES.flatMap((l) => [
      { url: `${BASE}/villas/${l.slug}`, lastModified: VILLAS_UPDATED, changeFrequency: "monthly" as const, priority: l.priority },
      ...(l.localized
        ? LOCALES.map((loc) => ({ url: `${BASE}/${loc}/villas/${l.slug}`, lastModified: VILLAS_UPDATED, changeFrequency: "monthly" as const, priority: l.priority - 0.1 }))
        : []),
    ]),
    { url: `${BASE}/contact`, lastModified: SITE_LAUNCH, changeFrequency: "monthly", priority: 0.5 },
    ...villaUrls,
    ...blogUrls,
  ];
}
