import { Suspense } from "react";
import {
  getActiveCategories,
  getPublicProducts,
  getStoreSettings,
} from "@/lib/data/store";
import { ProductsCatalogView } from "@/components/store/ProductsCatalogView";
import { ProductGridSkeleton } from "@/components/ui/Skeleton";

const PAGE_SIZE = 12;

interface ProductsPageProps {
  searchParams: Promise<{
    category?: string;
    search?: string;
    sort?: string;
    page?: string;
  }>;
}

async function ProductsListing({
  searchParams,
}: {
  searchParams: ProductsPageProps["searchParams"];
}) {
  const params = await searchParams;
  const categorySlug = params.category || undefined;
  const search = params.search || undefined;
  const sort =
    params.sort === "price_asc" || params.sort === "price_desc"
      ? params.sort
      : "newest";
  const currentPage = Math.max(1, Number(params.page) || 1);

  const [categories, { products, total }, settings] = await Promise.all([
    getActiveCategories(),
    getPublicProducts({
      categorySlug,
      search,
      sort,
      page: currentPage,
      limit: PAGE_SIZE,
    }),
    getStoreSettings(),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <ProductsCatalogView
      categories={categories}
      products={products}
      settings={settings}
      total={total}
      categorySlug={categorySlug}
      search={search}
      sort={sort}
      currentPage={currentPage}
      totalPages={totalPages}
    />
  );
}

export default function ProductsPage({ searchParams }: ProductsPageProps) {
  return (
    <Suspense
      fallback={
        <div className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 py-12">
          <ProductGridSkeleton count={8} />
        </div>
      }
    >
      <ProductsListing searchParams={searchParams} />
    </Suspense>
  );
}
