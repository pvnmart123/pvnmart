import type { Metadata } from "next";
import { Suspense } from "react";
import { getAdminCategories } from "@/lib/data/admin";
import { CategoryManager } from "@/components/admin/CategoryManager";
import { Skeleton } from "@/components/ui/Skeleton";

export const metadata: Metadata = {
  title: "Categories",
  description:
    "Organize PVN Mart grocery categories, sort order, and storefront category imagery.",
};

async function CategoriesContent() {
  const categories = await getAdminCategories();
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.18em] text-ink-muted">
          Catalog Organization
        </p>
        <h1 className="mt-1 font-editorial text-3xl text-ink">Categories</h1>
      </div>
      <CategoryManager initialCategories={categories} />
    </div>
  );
}

export default function AdminCategoriesPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <CategoriesContent />
    </Suspense>
  );
}

