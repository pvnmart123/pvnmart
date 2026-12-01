import { Suspense } from "react";
import {
  getActiveCategories,
  getPublicProducts,
  getStoreSettings,
} from "@/lib/data/store";
import { HomeShowcase } from "@/components/store/HomeShowcase";
import { ProductGridSkeleton } from "@/components/ui/Skeleton";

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
  return (
    <Suspense
      fallback={
        <div className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 py-16">
          <ProductGridSkeleton count={8} />
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
