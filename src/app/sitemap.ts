import type { MetadataRoute } from "next";
import { posts } from "@/lib/blog";
import { siteUrl } from "@/lib/site";
import { tools } from "@/lib/tools";

export default function sitemap(): MetadataRoute.Sitemap {
  const updated = new Date();

  const staticPages: MetadataRoute.Sitemap = [
    { url: siteUrl, lastModified: updated, changeFrequency: "weekly", priority: 1 },
    { url: `${siteUrl}/tools`, lastModified: updated, changeFrequency: "weekly", priority: 0.95 },
    { url: `${siteUrl}/blog`, lastModified: updated, changeFrequency: "weekly", priority: 0.8 },
    { url: `${siteUrl}/about`, lastModified: updated, changeFrequency: "monthly", priority: 0.6 },
    { url: `${siteUrl}/contact`, lastModified: updated, changeFrequency: "monthly", priority: 0.6 },
    { url: `${siteUrl}/privacy-policy`, lastModified: updated, changeFrequency: "yearly", priority: 0.3 },
    { url: `${siteUrl}/cookie-policy`, lastModified: updated, changeFrequency: "yearly", priority: 0.3 },
    { url: `${siteUrl}/terms-of-service`, lastModified: updated, changeFrequency: "yearly", priority: 0.3 },
    { url: `${siteUrl}/disclaimer`, lastModified: updated, changeFrequency: "yearly", priority: 0.3 },
  ];

  const toolPages: MetadataRoute.Sitemap = tools.map((tool) => ({
    url: `${siteUrl}/${tool.slug}`,
    lastModified: updated,
    changeFrequency: "weekly",
    priority: tool.category === "Online Compilers" ? 0.9 : 0.85,
  }));

  const blogPages: MetadataRoute.Sitemap = posts.map((post) => ({
    url: `${siteUrl}/blog/${post.slug}`,
    lastModified: new Date(`${post.updated ?? post.date}T12:00:00Z`),
    changeFrequency: "monthly",
    priority: 0.65,
  }));

  return [...staticPages, ...toolPages, ...blogPages];
}
