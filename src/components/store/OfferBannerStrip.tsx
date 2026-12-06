"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Check, Copy, Sparkles, Tag } from "lucide-react";
import type { StoreSettings } from "@/types/database";

interface OfferBannerStripProps {
  settings: StoreSettings;
  variant?: "featured" | "compact";
}

export function OfferBannerStrip({
  settings,
  variant = "featured",
}: OfferBannerStripProps) {
  const [copied, setCopied] = React.useState(false);

  if (!settings.offer_banner_enabled || !settings.offer_banner_title?.trim()) {
    return null;
  }

  const badge = settings.offer_banner_badge?.trim() || "Special Offer";
  const title = settings.offer_banner_title.trim();
  const subtitle = settings.offer_banner_subtitle?.trim();
  const code = settings.offer_banner_code?.trim().toUpperCase();
  const ctaText = settings.offer_banner_cta_text?.trim() || "Shop & Apply";
  const ctaHref = settings.offer_banner_cta_href?.trim() || "/products";

  const handleCopy = async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked in restricted contexts; code remains selectable
    }
  };

  if (variant === "compact") {
    return (
      <div className="rounded-md border border-[#C9DEC9] bg-[#E8F0E9]/70 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-start sm:items-center gap-2.5 min-w-0">
          <span className="inline-flex items-center gap-1 rounded-sm bg-[#123D2B] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-white shrink-0">
            <Tag className="h-3 w-3" />
            {badge}
          </span>
          <p className="text-xs sm:text-sm font-medium text-[#202720] leading-snug">
            {title}
            {subtitle ? (
              <span className="hidden md:inline font-normal text-[#515850]">
                {" "}
                — {subtitle}
              </span>
            ) : null}
          </p>
        </div>

        {code && (
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center justify-center gap-1.5 self-start sm:self-auto rounded-sm border border-[#123D2B]/30 bg-white px-3 py-1.5 text-xs font-mono font-semibold text-[#123D2B] hover:border-[#123D2B] transition-colors cursor-pointer shrink-0"
            title="Click to copy coupon code"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-700" />
                Copied {code}
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Use: {code}
              </>
            )}
          </button>
        )}
      </div>
    );
  }

  return (
    <section
      aria-label="Special Offer"
      className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 pt-6 sm:pt-8"
    >
      <div className="rounded-lg border border-[#D4DFD5] bg-[#E8F0E9]/85 px-5 py-5 sm:px-8 sm:py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 shadow-[0_8px_24px_-18px_rgba(18,61,43,0.18)]">
        <div className="space-y-1.5 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 rounded-sm bg-[#123D2B] px-2.5 py-1 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.16em] text-white">
            <Sparkles className="h-3 w-3 text-amber-300" />
            {badge}
          </div>
          <h2 className="font-editorial text-2xl sm:text-3xl text-[#202720] leading-tight">
            {title}
          </h2>
          {subtitle && (
            <p className="text-xs sm:text-sm text-[#3E453D] leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {code && (
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex h-11 items-center gap-2 rounded-md border border-dashed border-[#123D2B]/50 bg-white px-4 text-xs sm:text-sm font-mono font-semibold text-[#123D2B] hover:border-[#123D2B] hover:bg-[#FAF8F4] transition-colors cursor-pointer"
              title="Copy discount code"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-700" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  <span>Code: {code}</span>
                </>
              )}
            </button>
          )}

          <Link
            href={ctaHref}
            className="inline-flex h-11 items-center gap-2 rounded-md bg-[#123D2B] px-5 text-xs sm:text-sm font-medium text-white hover:bg-[#09291D] transition-colors"
          >
            {ctaText}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}

