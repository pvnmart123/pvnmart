import type { Metadata } from "next";
import { Suspense } from "react";
import {
  getActiveCategories,
  getPublicProducts,
  getStoreSettings,
} from "@/lib/data/store";
import { ProductsCatalogView } from "@/components/store/ProductsCatalogView";
import { ProductGridSkeleton } from "@/components/ui/Skeleton";
import { getPublicCatalogForSeo } from "@/lib/seo/public";

const PAGE_SIZE = 12;

interface ProductsPageProps {
  searchParams: Promise<{
    category?: string;
    search?: string;
    sort?: string;
    page?: string;
  }>;
}

export async function generateMetadata({
  searchParams,
}: ProductsPageProps): Promise<Metadata> {
  const params = await searchParams;
  const categorySlug = params.category?.trim();
  const search = params.search?.trim();

  if (search) {
    return {
      title: `Search: "${search}" — Groceries`,
      description: `Browse search results for "${search}" at PVN Mart — fresh groceries, grains, oils, and pantry essentials.`,
      robots: { index: false, follow: true },
    };
  }

  if (categorySlug) {
    const { categories } = await getPublicCatalogForSeo();
    const cat = categories.find((c) => c.slug === categorySlug);
    if (cat) {
      return {
        title: `${cat.name} — Shop Fresh Groceries`,
        description:
          cat.description ||
          `Shop authentic ${cat.name} delivered fresh from PVN Mart, Turakapeta (532458).`,
        alternates: {
          canonical: `/products?category=${encodeURIComponent(cat.slug)}`,
        },
      };
    }
  }

  return {
    title: "All Products & Grocery Catalog",
    description:
      "Browse all fresh produce, aged basmati & sona masoori rice, cold-pressed oils, A2 bilona ghee, spices, raw honey, and household essentials at PVN Mart.",
    alternates: {
      canonical: "/products",
    },
  };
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
