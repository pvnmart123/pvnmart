import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Plus } from "lucide-react";
import { getAdminProducts } from "@/lib/data/admin";
import { formatINR } from "@/lib/format";
import { Badge } from "@/components/ui/Badge";
import { ProductListActions } from "@/components/admin/ProductListActions";
import { Skeleton } from "@/components/ui/Skeleton";

export const metadata: Metadata = {
  title: "Products",
  description:
    "Manage PVN Mart grocery inventory, pricing, stock levels, and product photography.",
};

async function AdminProductsContent() {
  const products = await getAdminProducts();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-ink-muted">
            Catalog
          </p>
          <h1 className="mt-1 font-editorial text-3xl text-ink">Products</h1>
        </div>
        <Link
          href="/admin/products/new"
          className="inline-flex items-center gap-2 h-10 px-4 rounded-md bg-accent text-white text-xs font-medium hover:bg-accent-hover transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add Product
        </Link>
      </div>

      <div className="rounded-md border border-hairline bg-surface overflow-hidden">
        {products.length === 0 ? (
          <div className="p-10 text-center text-sm text-ink-secondary">
            No products yet. Create your first product to populate the catalog.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-hairline bg-canvas text-ink-muted uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3 font-medium">Product</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Price</th>
                  <th className="px-4 py-3 font-medium">Stock</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {products.map((product) => {
                  const thumb =
                    product.images?.find((i) => i.is_primary)?.image_url ??
                    product.images?.[0]?.image_url;
                  return (
                    <tr key={product.id} className="hover:bg-canvas/50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-11 w-9 shrink-0 rounded-sm border border-hairline bg-subtle overflow-hidden">
                            {thumb ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={thumb}
                                alt={product.name}
                                className="h-full w-full object-cover"
                              />
                            ) : null}
                          </div>
                          <div>
                            <Link
                              href={`/admin/products/${product.id}/edit`}
                              className="font-medium text-ink hover:text-accent"
                            >
                              {product.name}
                            </Link>
                            <div className="text-[11px] text-ink-muted font-mono">
                              {product.sku || product.slug}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-ink-secondary">
                        {product.category?.name ?? "—"}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {product.sale_price !== null ? (
                          <div>
                            <span className="font-semibold text-ink">
                              {formatINR(Number(product.sale_price))}
                            </span>
                            <span className="ml-1.5 text-[11px] text-ink-muted line-through">
                              {formatINR(Number(product.price))}
                            </span>
                          </div>
                        ) : (
                          <span className="font-semibold text-ink">
                            {formatINR(Number(product.price))}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        <span
                          className={`font-semibold ${
                            product.stock === 0
                              ? "text-red-700"
                              : product.stock <= product.low_stock_threshold
                              ? "text-amber-700"
                              : "text-ink"
                          }`}
                        >
                          {product.stock}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {product.is_archived ? (
                            <Badge tone="danger">Archived</Badge>
                          ) : product.is_visible ? (
                            <Badge tone="success">Visible</Badge>
                          ) : (
                            <Badge tone="neutral">Hidden</Badge>
                          )}
                          {product.is_featured && (
                            <Badge tone="info">Featured</Badge>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-3">
                          <Link
                            href={`/admin/products/${product.id}/edit`}
                            className="font-medium text-accent hover:underline"
                          >
                            Edit
                          </Link>
                          <ProductListActions
                            productId={product.id}
                            isArchived={product.is_archived}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AdminProductsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <AdminProductsContent />
    </Suspense>
  );
}

