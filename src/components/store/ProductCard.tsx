"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, ShoppingCart } from "lucide-react";
import type { Product } from "@/types/database";
import { formatINR } from "@/lib/format";
import { useCart } from "./CartProvider";
import { useToast } from "@/components/ui/Toaster";

const CARD_SLIDE_INTERVAL_MS = 3500;

export function ProductCard({ product }: { product: Product }) {
  const { addItem, items } = useCart();
  const { toast } = useToast();
  const [justAdded, setJustAdded] = React.useState(false);
  const [activeImageIndex, setActiveImageIndex] = React.useState(0);
  const [isHovered, setIsHovered] = React.useState(false);
  const prefersReducedMotion = useReducedMotion();

  const cardImages = React.useMemo(() => {
    const sorted = [...(product.images ?? [])].sort((a, b) => {
      if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
      return a.sort_order - b.sort_order;
    });
    return sorted.slice(0, 4);
  }, [product.images]);

  React.useEffect(() => {
    if (cardImages.length <= 1 || isHovered) return;
    const timer = window.setInterval(() => {
      setActiveImageIndex((prev) => (prev + 1) % cardImages.length);
    }, CARD_SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [cardImages.length, isHovered]);

  const primaryImage = cardImages[0]?.image_url ?? null;
  const activeImage =
    cardImages[activeImageIndex]?.image_url ?? primaryImage;
  const activeAlt =
    cardImages[activeImageIndex]?.alt_text || product.name;
  const hasSale =
    product.sale_price !== null && product.sale_price < product.price;
  const effectivePrice = hasSale ? product.sale_price! : product.price;
  const outOfStock = product.stock <= 0;
  const lowStock =
    product.stock > 0 && product.stock <= product.low_stock_threshold;

  const inCartQty =
    items.find((i) => i.productId === product.id)?.quantity ?? 0;
  const maxReached = !outOfStock && inCartQty >= product.stock;

  const handleQuickAdd = () => {
    const res = addItem(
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
      1
    );
    if (res.ok) {
      setJustAdded(true);
      toast.success(`Added "${product.name}" to your cart.`);
      setTimeout(() => setJustAdded(false), 1400);
    } else if (res.message) {
      toast.error(res.message);
    }
  };

  return (
    <motion.article
      whileHover={{ y: -3 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="group flex h-full flex-col justify-between rounded-[8px] border border-[#EAE6DC] bg-white p-2 sm:p-2.5 transition-shadow duration-300 hover:border-[#123D2B]/30 hover:shadow-[0_14px_30px_-16px_rgba(18,61,43,0.18)]"
    >
      <div>
        <Link
          href={`/products/${product.slug}`}
          className="relative block aspect-[4/4.3] w-full overflow-hidden rounded-[6px] bg-[#F8F6F0]"
        >
          {activeImage ? (
            <AnimatePresence mode="sync" initial={false}>
              <motion.img
                key={activeImage}
                src={activeImage}
                alt={activeAlt}
                loading="lazy"
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{
                  duration: prefersReducedMotion ? 0.01 : 0.45,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]"
              />
            </AnimatePresence>
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xs text-[#777D75]">
              No image
            </div>
          )}

          {cardImages.length > 1 && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-2 right-2 z-10 flex items-center gap-1 rounded-full bg-[#202720]/45 px-1.5 py-1"
            >
              {cardImages.map((img, idx) => (
                <span
                  key={img.id || idx}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    idx === activeImageIndex
                      ? "w-3 bg-white"
                      : "w-1.5 bg-white/55"
                  }`}
                />
              ))}
            </div>
          )}

          {/* Top-left restrained forest pill badge */}
          <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1">
            {outOfStock ? (
              <span className="rounded-[4px] bg-[#202720]/85 px-2.5 py-0.5 text-[11px] font-medium text-white">
                Sold Out
              </span>
            ) : hasSale ? (
              <span className="rounded-[4px] bg-[#123D2B] px-2.5 py-0.5 text-[11px] font-medium text-white">
                Sale
              </span>
            ) : product.is_bestseller ? (
              <span className="rounded-[4px] bg-[#123D2B] px-2.5 py-0.5 text-[11px] font-medium text-white">
                Bestseller
              </span>
            ) : lowStock ? (
              <span className="rounded-[4px] bg-amber-100 px-2.5 py-0.5 text-[11px] font-medium text-amber-900">
                Only {product.stock} left
              </span>
            ) : (
              <span className="rounded-[4px] bg-[#123D2B] px-2.5 py-0.5 text-[11px] font-medium text-white">
                Fresh
              </span>
            )}
          </div>
        </Link>

        <div className="px-1 pt-3 space-y-1">
          {product.category && (
            <p className="text-[11px] sm:text-xs font-medium uppercase tracking-[0.08em] text-[#8E938B] truncate">
              {product.category.name}
            </p>
          )}
          <Link
            href={`/products/${product.slug}`}
            className="block text-sm sm:text-[15px] font-semibold text-[#202720] group-hover:text-[#123D2B] transition-colors line-clamp-2 leading-snug min-h-[2.6rem]"
          >
            {product.name}
          </Link>
          {product.telugu_name ? (
            <p className="text-xs font-medium text-[#123D2B]/85 truncate font-[family-name:var(--font-telugu),var(--font-sans)]">
              {product.telugu_name}
            </p>
          ) : null}
        </div>
      </div>

      <div className="px-1 pb-0.5 mt-3 space-y-2.5">
        <div className="flex items-baseline gap-2 tabular-nums">
          <span className="text-[15px] sm:text-lg font-bold text-[#202720]">
            {formatINR(effectivePrice)}
          </span>
          {hasSale && (
            <span className="text-xs sm:text-sm text-[#9CA199] line-through">
              {formatINR(product.price)}
            </span>
          )}
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          disabled={outOfStock || maxReached}
          onClick={handleQuickAdd}
          className={`w-full h-10 inline-flex items-center justify-center gap-1.5 rounded-[5px] border px-2 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
            justAdded
              ? "bg-[#123D2B] text-white border-[#123D2B]"
              : "bg-[#FAF9F6] text-[#202720] border-[#E6E2D8] hover:bg-[#123D2B] hover:text-white hover:border-[#123D2B]"
          }`}
        >
          {justAdded ? (
            <>
              <Check className="h-3.5 w-3.5" />
              Added to Cart
            </>
          ) : outOfStock ? (
            "Out of Stock"
          ) : maxReached ? (
            "Max in Cart"
          ) : (
            <>
              <ShoppingCart className="h-3.5 w-3.5 opacity-80" />
              Add to Cart
            </>
          )}
        </motion.button>
      </div>
    </motion.article>
  );
}
