import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  getProductBySlug,
  getRelatedProducts,
  getStoreSettings,
} from "@/lib/data/store";
import { ProductDetailView } from "@/components/store/ProductDetailView";
import { Skeleton } from "@/components/ui/Skeleton";

async function ProductDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [product, settings] = await Promise.all([
    getProductBySlug(slug),
    getStoreSettings(),
  ]);

  if (!product) {
    notFound();
  }

  const related = await getRelatedProducts(product, 4);

  return (
    <ProductDetailView
      product={product}
      related={related}
      settings={settings}
    />
  );
}

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 py-6 lg:py-8 grid gap-6 lg:gap-10 lg:grid-cols-12">
          <Skeleton className="lg:col-span-6 aspect-[4/3] lg:h-[min(56vh,460px)] w-full" />
          <div className="lg:col-span-6 space-y-4">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-32 w-full" />
          </div>
        </div>
      }
    >
      <ProductDetailContent params={params} />
    </Suspense>
  );
}
