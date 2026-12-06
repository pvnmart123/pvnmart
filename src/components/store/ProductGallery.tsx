"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { ProductImage } from "@/types/database";

const GALLERY_SLIDE_INTERVAL_MS = 4000;

export function ProductGallery({
  images,
  productName,
}: {
  images: ProductImage[];
  productName: string;
}) {
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [isPaused, setIsPaused] = React.useState(false);
  const prefersReducedMotion = useReducedMotion();

  const galleryImages = React.useMemo(() => {
    const sorted = [...images].sort((a, b) => {
      if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
      return a.sort_order - b.sort_order;
    });
    return sorted.slice(0, 4);
  }, [images]);

  React.useEffect(() => {
    if (galleryImages.length <= 1 || isPaused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % galleryImages.length);
    }, GALLERY_SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [galleryImages.length, isPaused]);

  const safeIndex =
    activeIndex < galleryImages.length ? activeIndex : 0;
  const current = galleryImages[safeIndex] ?? galleryImages[0];

  if (!current) {
    return (
      <div className="aspect-[4/3] lg:h-[min(56vh,460px)] w-full rounded-md border border-hairline bg-subtle flex items-center justify-center text-sm text-ink-muted">
        No product photography available
      </div>
    );
  }

  return (
    <div
      className="space-y-2.5"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="aspect-[4/3] lg:aspect-auto lg:h-[min(56vh,460px)] w-full overflow-hidden rounded-md border border-hairline bg-subtle group relative">
        <AnimatePresence mode="sync" initial={false}>
          <motion.img
            key={current.id || current.image_url}
            src={current.image_url}
            alt={current.alt_text || productName}
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 1.02 }
            }
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{
              duration: prefersReducedMotion ? 0.01 : 0.45,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          />
        </AnimatePresence>
      </div>

      {galleryImages.length > 1 && (
        <div className="grid grid-cols-4 gap-2 sm:gap-2.5">
          {galleryImages.map((img, idx) => (
            <button
              key={img.id || `${img.image_url}-${idx}`}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`h-16 sm:h-20 lg:h-[min(10vh,76px)] overflow-hidden rounded-md border transition-all cursor-pointer ${
                idx === safeIndex
                  ? "border-accent ring-1 ring-accent"
                  : "border-hairline opacity-75 hover:opacity-100"
              }`}
              aria-label={`View image ${idx + 1} of ${productName}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img.image_url}
                alt={img.alt_text || `${productName} ${idx + 1}`}
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
