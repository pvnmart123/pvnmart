"use client";

import * as React from "react";
import Link from "next/link";
import { Check, Minus, Plus, ShoppingBag } from "lucide-react";
import type { Product } from "@/types/database";
import { useCart } from "./CartProvider";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toaster";

export function AddToCartPanel({ product }: { product: Product }) {
  const { addItem, items } = useCart();
  const { toast } = useToast();
  const [quantity, setQuantity] = React.useState(1);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const inCartQty =
    items.find((i) => i.productId === product.id)?.quantity ?? 0;
  const remainingAddable = Math.max(0, product.stock - inCartQty);
  const outOfStock = product.stock <= 0;

  const primaryImage =
    product.images?.find((img) => img.is_primary)?.image_url ??
    product.images?.[0]?.image_url ??
    null;

  const handleAdd = () => {
    setFeedback(null);
    const result = addItem(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        price: Number(product.price),
        salePrice:
          product.sale_price !== null ? Number(product.sale_price) : null,
        imageUrl: primaryImage,
        maxStock: product.stock,
      },
      quantity
    );

    if (!result.ok) {
      const msg = result.message ?? "Unable to add item to cart.";
      setFeedback({
        type: "error",
        text: msg,
      });
      toast.error(msg);
      return;
    }

    const successText = `Added ${quantity} × "${product.name}" to your cart.`;
    setFeedback({
      type: "success",
      text: `Added ${quantity} to your bag.`,
    });
    toast.success(successText);
    setQuantity(1);
  };

  return (
    <div className="space-y-4">
      {/* Stock status */}
      <div className="flex items-center gap-2 text-xs">
        <span
          className={`inline-block h-2 w-2 rounded-full ${
            outOfStock
              ? "bg-red-600"
              : product.stock <= product.low_stock_threshold
              ? "bg-amber-500"
              : "bg-emerald-600"
          }`}
        />
        <span className="text-ink-secondary font-medium">
          {outOfStock
            ? "Currently out of stock"
            : product.stock <= product.low_stock_threshold
            ? `Low stock — only ${product.stock} remaining`
            : `In stock (${product.stock} available)`}
        </span>
      </div>

      {/* Quantity & Add button */}
      <div className="flex items-stretch gap-2.5 sm:gap-3">
        <div className="inline-flex h-12 w-28 sm:w-36 shrink-0 items-center justify-between rounded-md border border-[#D3CDC0] bg-white px-1.5 sm:px-2">
          <button
            type="button"
            disabled={outOfStock || quantity <= 1}
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="inline-flex h-9 w-9 items-center justify-center rounded text-ink-secondary hover:bg-subtle hover:text-ink disabled:opacity-40 cursor-pointer"
            aria-label="Decrease quantity"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="text-sm font-semibold tabular-nums select-none text-ink">
            {quantity}
          </span>
          <button
            type="button"
            disabled={
              outOfStock || quantity >= Math.max(1, remainingAddable || product.stock)
            }
            onClick={() =>
              setQuantity((q) => Math.min(product.stock, q + 1))
            }
            className="inline-flex h-9 w-9 items-center justify-center rounded text-ink-secondary hover:bg-subtle hover:text-ink disabled:opacity-40 cursor-pointer"
            aria-label="Increase quantity"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <Button
          size="lg"
          disabled={outOfStock || remainingAddable === 0}
          onClick={handleAdd}
          className="h-12 flex-1 min-w-0 whitespace-nowrap shadow-xs"
        >
          <ShoppingBag className="h-4 w-4 shrink-0" />
          <span>
            {outOfStock
              ? "Out of Stock"
              : remainingAddable === 0
              ? "Max in Cart"
              : "Add to Cart"}
          </span>
        </Button>
      </div>

      {inCartQty > 0 && (
        <p className="text-xs text-ink-secondary">
          You currently have {inCartQty} in your{" "}
          <Link href="/cart" className="underline text-accent font-medium">
            shopping cart
          </Link>
          .
        </p>
      )}

      {feedback && (
        <div
          className={`flex items-center justify-between gap-3 rounded-md border px-3.5 py-2.5 text-xs ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          <span className="flex items-center gap-1.5">
            {feedback.type === "success" && <Check className="h-3.5 w-3.5" />}
            {feedback.text}
          </span>
          {feedback.type === "success" && (
            <Link
              href="/cart"
              className="font-semibold underline whitespace-nowrap"
            >
              View Cart
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

