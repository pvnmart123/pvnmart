"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { ProductImage } from "@/types/database";

export function ProductGallery({
  images,
  productName,
}: {
  images: ProductImage[];
  productName: string;
}) {
  const [activeIndex, setActiveIndex] = React.useState(0);
  const current = images[activeIndex] ?? images[0];

  if (!current) {
    return (
      <div className="aspect-[4/5] w-full rounded-sm border border-hairline bg-subtle flex items-center justify-center text-sm text-ink-muted">
        No product photography available
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="aspect-[4/5] w-full overflow-hidden rounded-sm border border-hairline bg-subtle group relative">
        <AnimatePresence mode="wait">
          <motion.img
            key={current.id}
            src={current.image_url}
            alt={current.alt_text || productName}
            initial={{ opacity: 0, scale: 1.02 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          />
        </AnimatePresence>
      </div>

      {images.length > 1 && (
        <div className="grid grid-cols-4 sm:grid-cols-5 gap-2.5">
          {images.map((img, idx) => (
            <button
              key={img.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`aspect-square overflow-hidden rounded-sm border transition-all cursor-pointer ${
                idx === activeIndex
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
