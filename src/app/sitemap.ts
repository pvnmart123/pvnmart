import type { MetadataRoute } from "next";
import { getPublicCatalogForSeo, getSiteBaseUrl } from "@/lib/seo/public";

const POLICY_SLUGS = ["shipping", "returns", "privacy", "terms"] as const;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteBaseUrl();
  const { categories, products } = await getPublicCatalogForSeo();
  const now = new Date();

  const staticEntries: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${baseUrl}/products`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
    ...POLICY_SLUGS.map((slug) => ({
      url: `${baseUrl}/policies/${slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.4,
    })),
  ];

  const categoryEntries: MetadataRoute.Sitemap = categories.map((cat) => ({
    url: `${baseUrl}/products?category=${encodeURIComponent(cat.slug)}`,
    lastModified: cat.updated_at ? new Date(cat.updated_at) : now,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const productEntries: MetadataRoute.Sitemap = products.map((product) => ({
    url: `${baseUrl}/products/${encodeURIComponent(product.slug)}`,
    lastModified: product.updated_at ? new Date(product.updated_at) : now,
    changeFrequency: "daily",
    priority: 0.85,
  }));

  return [...staticEntries, ...categoryEntries, ...productEntries];
}

