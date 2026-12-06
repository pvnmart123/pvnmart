"use client";

import Link from "next/link";
import { SearchX } from "lucide-react";
import type { Category, Product, StoreSettings } from "@/types/database";
import { ProductCard } from "@/components/store/ProductCard";
import { OfferBannerStrip } from "@/components/store/OfferBannerStrip";
import { EmptyState } from "@/components/ui/EmptyState";
import { Reveal } from "@/components/ui/Motion";

interface ProductsCatalogViewProps {
  categories: Category[];
  products: Product[];
  settings?: StoreSettings;
  total: number;
  categorySlug?: string;
  search?: string;
  sort: "newest" | "price_asc" | "price_desc";
  currentPage: number;
  totalPages: number;
}

export function ProductsCatalogView({
  categories,
  products,
  settings,
  total,
  categorySlug,
  search,
  sort,
  currentPage,
  totalPages,
}: ProductsCatalogViewProps) {
  const buildUrl = (overrides: Record<string, string | undefined>) => {
    const qp = new URLSearchParams();
    const nextCat =
      overrides.category !== undefined ? overrides.category : categorySlug;
    const nextSearch =
      overrides.search !== undefined ? overrides.search : search;
    const nextSort = overrides.sort !== undefined ? overrides.sort : sort;
    const nextPage = overrides.page !== undefined ? overrides.page : undefined;

    if (nextCat) qp.set("category", nextCat);
    if (nextSearch) qp.set("search", nextSearch);
    if (nextSort && nextSort !== "newest") qp.set("sort", nextSort);
    if (nextPage && nextPage !== "1") qp.set("page", nextPage);

    const qs = qp.toString();
    return qs ? `/products?${qs}` : "/products";
  };

  const activeCategory = categorySlug
    ? categories.find((c) => c.slug === categorySlug)
    : undefined;

  const headingTitle = activeCategory
    ? activeCategory.name
    : search
    ? `Results for "${search}"`
    : "All Products";

  return (
    <div className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 py-8 sm:py-12 space-y-6">
      {settings && <OfferBannerStrip settings={settings} variant="compact" />}

      {/* Header */}
      <div className="border-b border-hairline pb-8">
        <p className="text-xs uppercase tracking-[0.18em] text-ink-muted">
          Catalog
        </p>
        <div className="mt-2 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <h1 className="font-editorial text-4xl sm:text-5xl text-ink">{headingTitle}</h1>
          <p className="text-sm sm:text-base text-ink-secondary tabular-nums">
            {total} {total === 1 ? "item" : "items"}
          </p>
        </div>

        {/* Search + Filter + Sort toolbar */}
        <div className="mt-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Category Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={buildUrl({ category: undefined, page: "1" })}
              className={`px-3.5 py-2 rounded-sm text-xs sm:text-sm font-medium border transition-colors ${
                !categorySlug
                  ? "bg-ink text-white border-ink"
                  : "bg-surface text-ink-secondary border-hairline hover:border-ink/40"
              }`}
            >
              All
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={buildUrl({ category: cat.slug, page: "1" })}
                className={`px-3.5 py-2 rounded-sm text-xs sm:text-sm font-medium border transition-colors ${
                  categorySlug === cat.slug
                    ? "bg-ink text-white border-ink"
                    : "bg-surface text-ink-secondary border-hairline hover:border-ink/40"
                }`}
              >
                {cat.name}
              </Link>
            ))}
          </div>

          {/* Search & Sort Controls */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3">
            <form action="/products" method="get" className="flex items-center gap-2 w-full sm:w-auto">
              {categorySlug && (
                <input type="hidden" name="category" value={categorySlug} />
              )}
              {sort !== "newest" && (
                <input type="hidden" name="sort" value={sort} />
              )}
              <input
                type="search"
                name="search"
                defaultValue={search ?? ""}
                placeholder="Search products..."
                className="h-9 flex-1 sm:w-56 rounded-md border border-hairline bg-surface px-3 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
              />
              <button
                type="submit"
                className="h-9 px-3 rounded-md border border-hairline bg-surface text-xs font-medium text-ink hover:bg-subtle cursor-pointer shrink-0"
              >
                Filter
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-ink-muted">Sort:</span>
              <Link
                href={buildUrl({ sort: "newest", page: "1" })}
                className={`px-2.5 py-1.5 rounded-sm border ${
                  sort === "newest"
                    ? "border-accent bg-accent-soft text-accent font-medium"
                    : "border-hairline bg-surface text-ink-secondary hover:text-ink"
                }`}
              >
                Newest
              </Link>
              <Link
                href={buildUrl({ sort: "price_asc", page: "1" })}
                className={`px-2.5 py-1.5 rounded-sm border ${
                  sort === "price_asc"
                    ? "border-accent bg-accent-soft text-accent font-medium"
                    : "border-hairline bg-surface text-ink-secondary hover:text-ink"
                }`}
              >
                Price: Low–High
              </Link>
              <Link
                href={buildUrl({ sort: "price_desc", page: "1" })}
                className={`px-2.5 py-1.5 rounded-sm border ${
                  sort === "price_desc"
                    ? "border-accent bg-accent-soft text-accent font-medium"
                    : "border-hairline bg-surface text-ink-secondary hover:text-ink"
                }`}
              >
                Price: High–Low
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Results Grid */}
      <div className="pt-10">
        {products.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="No matching products found"
            description="Try clearing your search filter or exploring another category in the catalog."
            actionLabel="Reset Filters"
            actionHref="/products"
          />
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-5 gap-y-10">
              {products.map((product, idx) => (
                <Reveal key={product.id} delayMs={(idx % 4) * 65}>
                  <ProductCard product={product} />
                </Reveal>
              ))}
            </div>

            {totalPages > 1 && (
              <div className="mt-14 flex items-center justify-center gap-2 border-t border-hairline pt-8">
                {currentPage > 1 && (
                  <Link
                    href={buildUrl({ page: String(currentPage - 1) })}
                    className="h-9 px-4 inline-flex items-center rounded-md border border-hairline bg-surface text-xs font-medium text-ink hover:bg-subtle"
                  >
                    Previous
                  </Link>
                )}
                <span className="px-3 text-xs text-ink-secondary tabular-nums">
                  Page {currentPage} of {totalPages}
                </span>
                {currentPage < totalPages && (
                  <Link
                    href={buildUrl({ page: String(currentPage + 1) })}
                    className="h-9 px-4 inline-flex items-center rounded-md border border-hairline bg-surface text-xs font-medium text-ink hover:bg-subtle"
                  >
                    Next
                  </Link>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
