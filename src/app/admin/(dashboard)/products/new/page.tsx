import { Suspense } from "react";
import { getAdminCategories } from "@/lib/data/admin";
import { ProductForm } from "@/components/admin/ProductForm";
import { Skeleton } from "@/components/ui/Skeleton";

async function NewProductContent() {
  const categories = await getAdminCategories();
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.18em] text-ink-muted">
          Catalog
        </p>
        <h1 className="mt-1 font-editorial text-3xl text-ink">New Product</h1>
      </div>
      <ProductForm categories={categories} />
    </div>
  );
}

export default function AdminNewProductPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <NewProductContent />
    </Suspense>
  );
}

