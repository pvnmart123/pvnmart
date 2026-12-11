import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getAdminCategories, getAdminProductById } from "@/lib/data/admin";
import { ProductForm } from "@/components/admin/ProductForm";
import { Skeleton } from "@/components/ui/Skeleton";

export const metadata: Metadata = {
  title: "Edit Product",
  description:
    "Update product pricing, stock, Telugu search keywords, and gallery images on PVN Mart.",
};

async function EditProductContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [product, categories] = await Promise.all([
    getAdminProductById(id),
    getAdminCategories(),
  ]);

  if (!product) notFound();

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.18em] text-ink-muted">
          Edit Product
        </p>
        <h1 className="mt-1 font-editorial text-3xl text-ink">
          {product.name}
        </h1>
      </div>
      <ProductForm categories={categories} initialProduct={product} />
    </div>
  );
}

export default function AdminEditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <EditProductContent params={params} />
    </Suspense>
  );
}

