import type { Metadata } from "next";
import { Suspense } from "react";
import {
  getActiveCategories,
  getPublicProducts,
  getStoreSettings,
} from "@/lib/data/store";
import { HomeShowcase } from "@/components/store/HomeShowcase";
import { ProductGridSkeleton } from "@/components/ui/Skeleton";
import { getSiteBaseUrl } from "@/lib/seo/public";

export const metadata: Metadata = {
  title:
    "PVN Mart — Fresh Indian Groceries & Pantry Essentials | A to Z Mobile Mart",
  description:
    "Order fresh vegetables, aged basmati & sona masoori biyyam, cold-pressed oils, A2 bilona ghee, spices, and household staples from PVN Mart, Turakapeta (532458).",
  alternates: {
    canonical: "/",
  },
};

async function HomeContent() {
  const [settings, categories, featuredRes, latestRes, bestsellerRes] =
    await Promise.all([
      getStoreSettings(),
      getActiveCategories(),
      getPublicProducts({ featuredOnly: true, limit: 4 }),
      getPublicProducts({ sort: "newest", limit: 8 }),
      getPublicProducts({ bestsellerOnly: true, limit: 6 }),
    ]);

  return (
    <HomeShowcase
      settings={settings}
      categories={categories}
      featuredProducts={featuredRes.products}
      latestProducts={latestRes.products}
      bestsellers={bestsellerRes.products}
    />
  );
}

export default function HomePage() {
  const siteUrl = getSiteBaseUrl();
  const storeJsonLd = {
    "@context": "https://schema.org",
    "@type": "GroceryStore",
    name: "PVN Mart — A to Z Mobile Mart",
    url: siteUrl,
    logo: `${siteUrl}/app-logo.jpeg`,
    image: `${siteUrl}/images/hero-produce.jpg`,
    description:
      "Fresh groceries, cold-pressed oils, aged rice, spices, and pantry essentials delivered from Turakapeta, L.N. Peta Mandal, Srikakulam District, Andhra Pradesh 532458.",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Turakapeta, L.N. Peta Mandal",
      addressLocality: "Srikakulam",
      addressRegion: "Andhra Pradesh",
      postalCode: "532458",
      addressCountry: "IN",
    },
    priceRange: "₹",
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(storeJsonLd) }}
      />
      <Suspense
        fallback={
          <div className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 py-16">
            <ProductGridSkeleton count={8} />
          </div>
        }
      >
        <HomeContent />
      </Suspense>
    </>
  );
}
