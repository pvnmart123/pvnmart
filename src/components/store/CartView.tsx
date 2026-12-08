"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import type { StoreSettings } from "@/types/database";
import { useCart } from "./CartProvider";
import { formatINR } from "@/lib/format";
import { calculateOrderTotals } from "@/lib/orders/state-machine";
import { OfferBannerStrip } from "@/components/store/OfferBannerStrip";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toaster";

export function CartView({ settings }: { settings: StoreSettings }) {
  const { items, hydrated, subtotal, updateQuantity, removeItem } = useCart();
  const [notice, setNotice] = React.useState<string | null>(null);
  const { toast } = useToast();

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-16">
        <EmptyState
          icon={ShoppingBag}
          title="Your shopping bag is empty"
          description="Browse our curated collection and add items to your cart when you are ready."
          actionLabel="Explore Catalog"
          actionHref="/products"
        />
      </div>
    );
  }

  const totals = calculateOrderTotals(
    items.map((i) => ({
      price: i.price,
      salePrice: i.salePrice,
      quantity: i.quantity,
    })),
    settings
  );

  const amountToFreeShipping =
    settings.free_shipping_threshold > 0
      ? Math.max(0, settings.free_shipping_threshold - subtotal)
      : 0;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12">
      <div className="border-b border-hairline pb-6">
        <p className="text-xs uppercase tracking-[0.18em] text-ink-muted">
          Shopping Bag
        </p>
        <h1 className="mt-1.5 font-editorial text-4xl text-ink">Your Cart</h1>
      </div>

      <div className="mt-6">
        <OfferBannerStrip settings={settings} variant="compact" />
      </div>

      {notice && (
        <div className="mt-6 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          {notice}
        </div>
      )}

      <div className="mt-8 grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-8 divide-y divide-hairline border-t border-b border-hairline">
          {items.map((item) => {
            const unitPrice = item.salePrice ?? item.price;
            return (
              <div
                key={item.productId}
                className="py-6 flex gap-4 sm:gap-6 items-start"
              >
                <Link
                  href={`/products/${item.slug}`}
                  className="h-28 w-22 shrink-0 overflow-hidden rounded-sm border border-hairline bg-subtle"
                >
                  {item.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[10px] text-ink-muted">
                      No image
                    </div>
                  )}
                </Link>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <Link
                        href={`/products/${item.slug}`}
                        className="text-sm font-medium text-ink hover:text-accent transition-colors"
                      >
                        {item.name}
                      </Link>
                      <p className="mt-1 text-xs text-ink-secondary tabular-nums">
                        {formatINR(unitPrice)} each
                      </p>
                      <p className="mt-0.5 text-[11px] text-ink-muted">
                        {item.maxStock} available in stock
                      </p>
                    </div>
                    <p className="text-sm font-semibold text-ink tabular-nums">
                      {formatINR(unitPrice * item.quantity)}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between">
                    <div className="inline-flex h-9 items-center rounded-md border border-hairline bg-surface">
                      <button
                        type="button"
                        onClick={() => {
                          setNotice(null);
                          updateQuantity(item.productId, item.quantity - 1);
                        }}
                        className="px-2.5 text-ink-secondary hover:text-ink cursor-pointer"
                        aria-label={`Decrease quantity of ${item.name}`}
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="px-2.5 text-xs font-medium tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={item.quantity >= item.maxStock}
                        onClick={() => {
                          const res = updateQuantity(
                            item.productId,
                            item.quantity + 1
                          );
                          if (!res.ok && res.message) {
                            setNotice(res.message);
                            toast.warning(res.message);
                          } else {
                            setNotice(null);
                          }
                        }}
                        className="px-2.5 text-ink-secondary hover:text-ink disabled:opacity-35 cursor-pointer"
                        aria-label={`Increase quantity of ${item.name}`}
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        removeItem(item.productId);
                        toast.info(`Removed "${item.name}" from cart.`);
                      }}
                      className="inline-flex items-center gap-1 text-xs text-ink-muted hover:text-red-700 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Summary */}
        <aside className="lg:col-span-4">
          <div className="rounded-md border border-hairline bg-surface p-6 space-y-5 sticky top-28">
            <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-ink">
              Order Summary
            </h2>

            <div className="space-y-3 text-sm border-b border-hairline pb-4">
              <div className="flex justify-between text-ink-secondary">
                <span>Subtotal</span>
                <span className="tabular-nums text-ink">
                  {formatINR(totals.subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-ink-secondary">
                <span>Shipping</span>
                <span className="tabular-nums text-ink">
                  {formatINR(totals.shipping)}
                </span>
              </div>
              {amountToFreeShipping > 0 && (
                <p className="text-xs text-accent bg-accent-soft px-3 py-2 rounded-sm">
                  Add {formatINR(amountToFreeShipping)} more for free
                  shipping.
                </p>
              )}
            </div>

            <div className="flex justify-between items-baseline">
              <span className="text-sm font-semibold text-ink">Total</span>
              <span className="text-lg font-semibold text-ink tabular-nums">
                {formatINR(totals.total)}
              </span>
            </div>

            <Link
              href="/checkout"
              className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-md bg-accent text-white text-sm font-medium hover:bg-accent-hover transition-colors"
            >
              Proceed to Checkout
              <ArrowRight className="h-4 w-4" />
            </Link>

            <p className="text-[11px] text-ink-muted leading-relaxed">
              Final order totals are verified on the server at checkout.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

