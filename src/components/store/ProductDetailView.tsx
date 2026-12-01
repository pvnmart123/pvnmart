"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { Product, StoreSettings } from "@/types/database";
import { formatINR } from "@/lib/format";
import { ProductGallery } from "@/components/store/ProductGallery";
import { AddToCartPanel } from "@/components/store/AddToCartPanel";
import { ProductCard } from "@/components/store/ProductCard";
import { Reveal } from "@/components/ui/Motion";

interface ProductDetailViewProps {
  product: Product;
  related: Product[];
  settings: StoreSettings;
}

export function ProductDetailView({
  product,
  related,
  settings,
}: ProductDetailViewProps) {
  const hasSale =
    product.sale_price !== null && product.sale_price < product.price;
  const effectivePrice = hasSale ? product.sale_price! : product.price;

  return (
    <div className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 py-10 lg:py-14">
      <Link
        href="/products"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-ink mb-8"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to catalog
      </Link>

      <div className="grid gap-10 lg:grid-cols-12">
        {/* Left: Multi-image gallery */}
        <div className="lg:col-span-7">
          <ProductGallery
            images={product.images ?? []}
            productName={product.name}
          />
        </div>

        {/* Right: Details & Add to Cart */}
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-2.5 border-b border-hairline pb-6">
            {product.category && (
              <Link
                href={`/products?category=${encodeURIComponent(
                  product.category.slug
                )}`}
                className="text-xs sm:text-sm uppercase tracking-[0.16em] text-accent font-medium"
              >
                {product.category.name}
              </Link>
            )}
            <h1 className="font-editorial text-3xl sm:text-4xl lg:text-5xl text-ink leading-tight">
              {product.name}
            </h1>

            <div className="pt-2 flex items-baseline gap-3 tabular-nums">
              <span className="text-2xl sm:text-3xl font-semibold text-ink">
                {formatINR(effectivePrice)}
              </span>
              {hasSale && (
                <>
                  <span className="text-base sm:text-lg text-ink-muted line-through">
                    {formatINR(product.price)}
                  </span>
                  <span className="rounded-sm bg-accent-soft px-2.5 py-0.5 text-xs sm:text-sm font-medium text-accent">
                    Save {formatINR(product.price - effectivePrice)}
                  </span>
                </>
              )}
            </div>
            <p className="text-xs sm:text-sm text-ink-muted">
              Inclusive of applicable taxes.{" "}
              {settings.free_shipping_threshold > 0
                ? `Free shipping on orders above ${formatINR(
                    settings.free_shipping_threshold
                  )}.`
                : ""}
            </p>
          </div>

          {product.short_description && (
            <p className="text-sm text-ink-secondary leading-relaxed">
              {product.short_description}
            </p>
          )}

          <AddToCartPanel product={product} />

          {/* Full Description */}
          {product.description && (
            <div className="border-t border-hairline pt-6 space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-ink">
                Product Details
              </h2>
              <div className="text-sm text-ink-secondary leading-relaxed whitespace-pre-line">
                {product.description}
              </div>
            </div>
          )}

          {product.sku && (
            <p className="text-xs text-ink-muted font-mono">
              SKU: {product.sku}
            </p>
          )}
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-20 border-t border-hairline pt-12">
          <Reveal>
            <h2 className="font-editorial text-3xl text-ink mb-8">
              Related Goods
            </h2>
          </Reveal>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-x-5 gap-y-10">
            {related.map((item, idx) => (
              <Reveal key={item.id} delayMs={idx * 75}>
                <ProductCard product={item} />
              </Reveal>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
