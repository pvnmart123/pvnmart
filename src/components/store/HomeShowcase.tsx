"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  ChevronRight,
  Leaf,
  PackageCheck,
  RotateCcw,
  ShieldCheck,
  Sprout,
  Truck,
} from "lucide-react";
import type { Category, Product, StoreSettings } from "@/types/database";
import { formatINR } from "@/lib/format";
import { ProductCard } from "@/components/store/ProductCard";
import { OfferBannerStrip } from "@/components/store/OfferBannerStrip";
import {
  HeroParallax,
  Reveal,
  ScrollFloatSection,
} from "@/components/ui/Motion";

interface HomeShowcaseProps {
  settings: StoreSettings;
  categories: Category[];
  featuredProducts: Product[];
  latestProducts: Product[];
  bestsellers: Product[];
}

interface HeroSlide {
  id: string;
  image: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  teluguLine: string;
  ctaText: string;
  ctaHref: string;
  secondaryText: string;
  secondaryHref: string;
}

const HERO_INTERVAL_MS = 5000;

export function HomeShowcase({
  settings,
  categories,
  featuredProducts,
  latestProducts,
  bestsellers,
}: HomeShowcaseProps) {
  const favorites =
    bestsellers.length > 0 ? bestsellers : featuredProducts.slice(0, 6);
  const heroImage = settings.hero_image_url || "/images/hero-produce.jpg";
  const prefersReducedMotion = useReducedMotion();

  const slides: HeroSlide[] = React.useMemo(
    () => [
      {
        id: "fresh-produce",
        image: heroImage,
        eyebrow: "Natural. Fresh. Wholesome. · తాజా సరుకులు",
        title: settings.hero_title || "Good groceries.\nBetter living.",
        subtitle:
          settings.hero_subtitle ||
          "Handpicked everyday essentials & gourmet foods, delivered fresh to your doorstep.",
        teluguLine:
          "మీ ఇంటి రోజువారీ అవసరాలు — Intiki fresh ga, nammakam tho!",
        ctaText: settings.hero_cta_text || "Shop Fresh Groceries",
        ctaHref: settings.hero_cta_href || "/products",
        secondaryText: "Browse Categories",
        secondaryHref: "#categories-strip",
      },
      {
        id: "oils-ghee",
        image: "/images/hero-oils.jpg",
        eyebrow: "Wood-Pressed. Unrefined. · గానుగ నూనెలు",
        title: "Pure oils.\nGolden harvests.",
        subtitle:
          "Traditional wooden-ghani oils, slow-churned Gir cow bilona ghee, and single-origin aromatic spices.",
        teluguLine:
          "గానుగ నూనెలు & స్వచ్ఛమైన ఆవు నెయ్యి — Asalu village purity mee vantilloki!",
        ctaText: "Shop Oils & Ghee",
        ctaHref: "/products?category=oils-ghee",
        secondaryText: "Explore Spices",
        secondaryHref: "/products?category=spices-honey",
      },
      {
        id: "grains-staples",
        image: "/images/hero-staples.jpg",
        eyebrow: "Heritage Pantry. Daily Warmth. · నాణ్యమైన దినుసులు",
        title: "Aged grains.\nCrafted staples.",
        subtitle:
          "Two-year aged Dehraduni basmati, unpolished dals, wild forest honey, and freshly baked sourdough.",
        teluguLine:
          "పాత బియ్యం, పప్పులు & అడవి తేనె — Intlo andaru istapade rojuvari ruchi!",
        ctaText: "Shop Grains & Pulses",
        ctaHref: "/products?category=grains-pulses",
        secondaryText: "Dairy & Bakery",
        secondaryHref: "/products?category=dairy-bakery",
      },
    ],
    [
      heroImage,
      settings.hero_cta_href,
      settings.hero_cta_text,
      settings.hero_subtitle,
      settings.hero_title,
    ]
  );

  const [activeSlide, setActiveSlide] = React.useState(0);
  const [isPaused, setIsPaused] = React.useState(false);
  const favoritesRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (isPaused || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, HERO_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isPaused, slides.length]);

  const scrollFavoritesRight = () => {
    favoritesRef.current?.scrollBy({ left: 320, behavior: "smooth" });
  };

  const currentSlide = slides[activeSlide] ?? slides[0];
  const fadeDuration = prefersReducedMotion ? 0.01 : 0.65;

  return (
    <div>
      {/* 1. Seamless Editorial Rotating Hero (5s interval, full-bleed mobile & desktop) */}
      <section
        className="relative bg-[#EFECE4] border-b border-[#E8E4DA] overflow-hidden"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        {/* Seamless full-bleed rotating photography background */}
        <div className="absolute inset-0 pointer-events-none">
          <HeroParallax intensity={24} className="h-full w-full">
            <AnimatePresence mode="sync" initial={false}>
              <motion.img
                key={currentSlide.id}
                src={currentSlide.image}
                alt={currentSlide.title.replace(/\n/g, " ")}
                initial={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 1.03 }
                }
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: fadeDuration, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-0 h-full w-full object-cover object-[76%_bottom] sm:object-right"
              />
            </AnimatePresence>
          </HeroParallax>

          {/* Subtle mobile top-to-bottom tint so headline stays crisp while lower/right photo remains vivid */}
          <div className="lg:hidden absolute inset-0 bg-gradient-to-b from-[#EFECE4]/80 via-[#EFECE4]/32 via-48% to-transparent" />
          {/* Desktop smooth left feather into warm ivory surface */}
          <div className="hidden lg:block absolute inset-0 bg-gradient-to-r from-[#EFECE4] via-[#EFECE4]/90 via-40% to-transparent" />
        </div>

        <div className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 pt-8 pb-28 sm:pt-10 sm:pb-32 lg:py-24 relative z-10">
          <div className="lg:max-w-[640px] space-y-5 sm:space-y-6">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={currentSlide.id}
                initial={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, y: 10 }
                }
                animate={{ opacity: 1, y: 0 }}
                exit={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, y: -8 }
                }
                transition={{
                  duration: prefersReducedMotion ? 0.01 : 0.42,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="space-y-5 sm:space-y-6"
              >
                <div className="flex items-center gap-3 text-xs sm:text-[13px] font-semibold uppercase tracking-[0.2em] text-[#123D2B]">
                  <span className="h-px w-6 bg-[#123D2B]" />
                  <span>{currentSlide.eyebrow}</span>
                </div>

                <h1 className="font-editorial text-[2.75rem] sm:text-6xl lg:text-[4.75rem] xl:text-[5.25rem] leading-[1.03] text-[#1D2820] whitespace-pre-line drop-shadow-[0_1px_12px_rgba(239,236,228,0.8)] lg:drop-shadow-none">
                  {currentSlide.title}
                </h1>

                <p className="max-w-xl text-[15px] sm:text-lg lg:text-[19px] font-medium lg:font-normal text-[#232C24] lg:text-[#515850] leading-relaxed drop-shadow-[0_1px_10px_rgba(239,236,228,0.95)] lg:drop-shadow-none">
                  {currentSlide.subtitle}
                </p>

                <p className="max-w-xl text-[13.5px] sm:text-[15px] font-semibold text-[#123D2B] leading-snug font-[family-name:var(--font-telugu),var(--font-sans)] drop-shadow-[0_1px_10px_rgba(239,236,228,0.95)] lg:drop-shadow-none">
                  {currentSlide.teluguLine}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    href={currentSlide.ctaHref}
                    className="group inline-flex items-center gap-2 h-12 px-6 sm:px-7 rounded-md bg-[#123D2B] text-white text-sm sm:text-[15px] font-medium hover:bg-[#09291D] transition-all duration-200 hover:shadow-md"
                  >
                    {currentSlide.ctaText}
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </Link>
                  <a
                    href={currentSlide.secondaryHref}
                    className="group inline-flex items-center gap-1.5 h-12 px-5 sm:px-6 rounded-md border border-[#E8E4DA] bg-white/95 lg:bg-white text-sm sm:text-[15px] font-medium text-[#202720] hover:border-[#123D2B]/40 transition-colors"
                  >
                    {currentSlide.secondaryText}
                    <ChevronRight className="h-4 w-4 text-[#777D75] transition-transform duration-200 group-hover:translate-x-0.5" />
                  </a>
                </div>
              </motion.div>
            </AnimatePresence>

            {/* 4 Inline Trust Benefits */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-4 pt-2 sm:pt-4">
              <div className="flex items-center gap-2 rounded-sm bg-[#EFECE4]/78 lg:bg-transparent px-2.5 py-1.5 lg:p-0 text-xs sm:text-[13px] text-[#202720] lg:text-[#515850]">
                <Sprout className="h-4 w-4 text-[#123D2B] shrink-0" />
                <span className="leading-tight font-medium">
                  Panta Nunchi Fresh
                </span>
              </div>
              <div className="flex items-center gap-2 rounded-sm bg-[#EFECE4]/78 lg:bg-transparent px-2.5 py-1.5 lg:p-0 text-xs sm:text-[13px] text-[#202720] lg:text-[#515850]">
                <ShieldCheck className="h-4 w-4 text-[#123D2B] shrink-0" />
                <span className="leading-tight font-medium">
                  100% Swachhamaina
                </span>
              </div>
              <div className="flex items-center gap-2 rounded-sm bg-[#EFECE4]/78 lg:bg-transparent px-2.5 py-1.5 lg:p-0 text-xs sm:text-[13px] text-[#202720] lg:text-[#515850]">
                <Truck className="h-4 w-4 text-[#123D2B] shrink-0" />
                <span className="leading-tight font-medium">
                  Fast Intiki Delivery
                </span>
              </div>
              <div className="flex items-center gap-2 rounded-sm bg-[#EFECE4]/78 lg:bg-transparent px-2.5 py-1.5 lg:p-0 text-xs sm:text-[13px] text-[#202720] lg:text-[#515850]">
                <PackageCheck className="h-4 w-4 text-[#123D2B] shrink-0" />
                <span className="leading-tight font-medium">
                  PhonePe / UPI &amp; COD
                </span>
              </div>
            </div>
          </div>

          {/* Interactive Slide Dots (bottom-left above categories card) */}
          <div
            className="flex items-center gap-2 absolute bottom-9 left-4 sm:left-8 lg:bottom-12 lg:left-12 xl:left-16 z-20"
            role="tablist"
            aria-label="Hero showcase slides"
          >
            {slides.map((slide, idx) => {
              const isActive = idx === activeSlide;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`Show hero slide ${idx + 1}: ${slide.eyebrow}`}
                  onClick={() => setActiveSlide(idx)}
                  className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                    isActive
                      ? "w-7 bg-[#123D2B]"
                      : "w-2 bg-[#123D2B]/35 hover:bg-[#123D2B]/65"
                  }`}
                />
              );
            })}
          </div>

          {/* Floating Delivery Pill over Hero Background (mobile + desktop) */}
          <motion.div
            initial={{ opacity: 1, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
            whileHover={{ y: -2 }}
            className="flex absolute bottom-8 right-4 sm:right-8 lg:bottom-12 lg:right-12 xl:right-16 z-20 rounded-md bg-[#123D2B] text-white px-3.5 py-2 lg:px-4 lg:py-3 shadow-lg items-center gap-2.5 lg:gap-3"
          >
            <Truck className="h-4 w-4 lg:h-5 lg:w-5 text-emerald-300 shrink-0" />
            <div className="leading-tight">
              <p className="text-xs lg:text-sm font-semibold">Free delivery</p>
              <p className="text-[11px] lg:text-xs text-white/85 tabular-nums">
                above {formatINR(settings.free_shipping_threshold)}
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. Elevated Horizontal Category Shortcuts Strip */}
      {categories.length > 0 && (
        <section
          id="categories-strip"
          className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 -mt-5 lg:-mt-8 relative z-20"
        >
          <Reveal>
            <div className="rounded-xl border border-[#EAE6DC] bg-white px-3 sm:px-8 py-4 sm:py-6 shadow-[0_14px_34px_-22px_rgba(18,61,43,0.18)] overflow-hidden">
              <div className="flex w-full overflow-x-auto sm:grid sm:grid-cols-4 lg:grid-cols-7 gap-4 sm:gap-6 items-start pb-1 sm:pb-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {categories.slice(0, 6).map((cat) => (
                  <motion.div
                    key={cat.id}
                    whileHover={{ y: -3 }}
                    transition={{ duration: 0.2 }}
                    className="shrink-0 w-[86px] sm:w-auto"
                  >
                    <Link
                      href={`/products?category=${encodeURIComponent(
                        cat.slug
                      )}`}
                      className="group flex flex-col items-center text-center gap-2 py-1"
                    >
                      <div className="h-16 w-20 sm:h-[76px] sm:w-[88px] flex items-center justify-center bg-white overflow-hidden transition-transform duration-300 group-hover:scale-105">
                        {cat.image_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={cat.image_url}
                            alt={cat.name}
                            className="h-full w-full object-cover [mask-image:radial-gradient(closest-side,#000_76%,transparent_100%)]"
                          />
                        ) : (
                          <div className="h-14 w-14 rounded-full bg-[#F8F6F0] flex items-center justify-center text-xs text-[#777D75]">
                            {cat.name.slice(0, 2)}
                          </div>
                        )}
                      </div>
                      <div>
                        <p className="text-xs sm:text-sm font-semibold text-[#202720] group-hover:text-[#123D2B] transition-colors leading-tight">
                          {cat.name}
                        </p>
                        <p className="text-[11px] sm:text-xs text-[#777D75] mt-0.5">
                          Shop aisle
                        </p>
                      </div>
                    </Link>
                  </motion.div>
                ))}

                <motion.div
                  whileHover={{ y: -3 }}
                  transition={{ duration: 0.2 }}
                  className="shrink-0 w-[86px] sm:w-auto"
                >
                  <Link
                    href="/products"
                    className="group flex flex-col items-center text-center gap-2 py-1"
                  >
                    <div className="h-16 flex items-center justify-center sm:h-[76px]">
                      <div className="h-12 w-12 sm:h-14 sm:w-14 rounded-full border border-[#C8CDC6] bg-white flex items-center justify-center text-[#202720] group-hover:bg-[#123D2B] group-hover:text-white group-hover:border-[#123D2B] transition-all duration-300">
                        <ChevronRight className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-0.5" />
                      </div>
                    </div>
                    <div>
                      <p className="text-xs sm:text-sm font-semibold text-[#202720]">
                        View All
                      </p>
                      <p className="text-[11px] sm:text-xs text-[#777D75] mt-0.5">
                        Categories
                      </p>
                    </div>
                  </Link>
                </motion.div>
              </div>
            </div>
          </Reveal>
        </section>
      )}

      {/* 2b. Dedicated New-User / Offers Discount Banner */}
      <OfferBannerStrip settings={settings} variant="featured" />

      {/* 3. BEST SELLERS — Customer Favorites Carousel */}
      {favorites.length > 0 && (
        <section className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 pt-12 sm:pt-14 pb-10">
          <Reveal>
            <div className="flex items-end justify-between gap-2 sm:gap-4 mb-6 sm:mb-7">
              <div>
                <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.2em] text-[#777D75]">
                  Best Sellers &middot; Andaru Istapadevi
                </p>
                <h2 className="mt-1 font-editorial text-[28px] sm:text-4xl text-[#202720] leading-tight">
                  Customer Favorites
                </h2>
              </div>
              <Link
                href="/products"
                className="group shrink-0 whitespace-nowrap text-xs sm:text-[15px] font-medium text-[#123D2B] hover:underline inline-flex items-center gap-1"
              >
                View all products
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
            </div>
          </Reveal>

          <div className="relative">
            <div
              ref={favoritesRef}
              className="flex gap-3 sm:gap-4 overflow-x-auto pb-2 snap-x snap-mandatory scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {favorites.slice(0, 8).map((product, idx) => (
                <Reveal
                  key={product.id}
                  delayMs={idx * 55}
                  className="w-[46.5%] sm:w-[31%] md:w-[23.5%] lg:w-[18.9%] shrink-0 snap-start"
                >
                  <ProductCard product={product} />
                </Reveal>
              ))}
            </div>

            {favorites.length > 5 && (
              <button
                type="button"
                onClick={scrollFavoritesRight}
                aria-label="Scroll customer favorites right"
                className="hidden lg:flex absolute -right-4 top-1/2 -translate-y-1/2 z-20 h-9 w-9 items-center justify-center rounded-full border border-[#EAE6DC] bg-white text-[#202720] shadow-md hover:bg-[#123D2B] hover:text-white hover:border-[#123D2B] transition-colors cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </section>
      )}

      {/* 4. Three Editorial Promotional Collection Panels */}
      <ScrollFloatSection className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 py-6">
        <div className="grid grid-cols-1 md:grid-cols-3 items-stretch gap-4 sm:gap-5">
          {/* Panel 1: Dark Forest Green */}
          <Reveal delayMs={0} className="h-full min-w-0">
            <motion.div
              whileHover={{ y: -3 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="group relative h-full min-h-[200px] sm:h-[246px] overflow-hidden rounded-lg bg-[#123D2B] text-white flex items-center justify-between gap-2 p-5 sm:p-7"
            >
              <div className="relative z-10 space-y-2.5 sm:space-y-3 w-[58%] sm:max-w-[58%]">
                <h3 className="font-editorial text-2xl sm:text-[26px] lg:text-[28px] xl:text-[32px] leading-[1.12]">
                  Summer
                  <br />
                  Essentials
                </h3>
                <p className="text-[13px] sm:text-sm text-white/85 leading-relaxed line-clamp-2">
                  Stay fresh &amp; healthy — Eenda kalam special fresh items
                </p>
                <Link
                  href="/products?category=fresh-produce"
                  className="inline-flex items-center gap-1.5 h-9 px-4 rounded-sm bg-white text-[#202720] text-xs sm:text-sm font-semibold hover:bg-[#F8F6F0] transition-colors"
                >
                  Shop Now
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/promo-summer.jpg"
                alt="Fresh seasonal produce basket"
                loading="lazy"
                className="h-28 w-28 rounded-md sm:rounded-none sm:h-full sm:w-[56%] shrink-0 object-cover sm:absolute sm:right-0 sm:inset-y-0 sm:[mask-image:linear-gradient(to_right,transparent_0%,black_30%)] transition-transform duration-700 group-hover:scale-105 pointer-events-none"
              />
            </motion.div>
          </Reveal>

          {/* Panel 2: Soft Warm Ivory */}
          <Reveal delayMs={85} className="h-full min-w-0">
            <motion.div
              whileHover={{ y: -3 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="group relative h-full min-h-[200px] sm:h-[246px] overflow-hidden rounded-lg border border-[#E8E4DA] bg-[#F7F5EE] flex items-center justify-between gap-2 p-5 sm:p-7"
            >
              <div className="relative z-10 space-y-2.5 sm:space-y-3 w-[58%] sm:max-w-[58%]">
                <h3 className="font-editorial text-2xl sm:text-[26px] lg:text-[28px] xl:text-[32px] leading-[1.12] text-[#202720]">
                  Pure Oils
                  <br />
                  <span className="whitespace-nowrap">Pure Goodness</span>
                </h3>
                <p className="text-[13px] sm:text-sm text-[#515850] leading-relaxed line-clamp-2">
                  Cold-pressed oils — Aarogyam kosam swachhamaina nune
                </p>
                <Link
                  href="/products?category=oils-ghee"
                  className="inline-flex items-center gap-1.5 h-9 px-4 rounded-sm border border-[#E8E4DA] bg-white text-[#202720] text-xs sm:text-sm font-semibold hover:border-[#123D2B]/40 transition-colors"
                >
                  Explore Oils
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/promo-oils.jpg"
                alt="Cold-pressed cooking oils"
                loading="lazy"
                className="h-28 w-28 rounded-md sm:rounded-none sm:h-full sm:w-[56%] shrink-0 object-cover object-center sm:absolute sm:right-0 sm:inset-y-0 sm:[mask-image:linear-gradient(to_right,transparent_0%,black_30%)] transition-transform duration-700 group-hover:scale-105 pointer-events-none"
              />
            </motion.div>
          </Reveal>

          {/* Panel 3: Warm Linen */}
          <Reveal delayMs={170} className="h-full min-w-0">
            <motion.div
              whileHover={{ y: -3 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="group relative h-full min-h-[200px] sm:h-[246px] overflow-hidden rounded-lg border border-[#E8E4DA] bg-[#EDE8DE] flex items-center justify-between gap-2 p-5 sm:p-7"
            >
              <div className="relative z-10 space-y-2.5 sm:space-y-3 w-[58%] sm:max-w-[58%]">
                <h3 className="font-editorial text-2xl sm:text-[26px] lg:text-[28px] xl:text-[32px] leading-[1.12] text-[#202720]">
                  Grains You
                  <br />
                  Can Trust
                </h3>
                <p className="text-[13px] sm:text-sm text-[#515850] leading-relaxed line-clamp-2">
                  Aged basmati &amp; grains — Ruchi mariyu shakti rendu
                </p>
                <Link
                  href="/products?category=grains-pulses"
                  className="inline-flex items-center gap-1.5 h-9 px-4 rounded-sm border border-[#E8E4DA] bg-white text-[#202720] text-xs sm:text-sm font-semibold hover:border-[#123D2B]/40 transition-colors"
                >
                  Shop Grains
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/promo-grains.jpg"
                alt="Heirloom basmati rice and wheat stalks"
                loading="lazy"
                className="h-28 w-28 rounded-md sm:rounded-none sm:h-full sm:w-[56%] shrink-0 object-cover sm:absolute sm:right-0 sm:inset-y-0 sm:[mask-image:linear-gradient(to_right,transparent_0%,black_30%)] transition-transform duration-700 group-hover:scale-105 pointer-events-none"
              />
            </motion.div>
          </Reveal>
        </div>
      </ScrollFloatSection>

      {/* 5. Latest Arrivals */}
      <section className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 py-12">
        <Reveal>
          <div className="flex items-end justify-between gap-4 mb-7">
            <div>
              <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.2em] text-[#777D75]">
                Fresh Restocks &middot; Kotha Stock
              </p>
              <h2 className="mt-1 font-editorial text-[28px] sm:text-4xl text-[#202720]">
                Latest Products
              </h2>
            </div>
            <Link
              href="/products?sort=newest"
              className="group shrink-0 whitespace-nowrap text-xs sm:text-[15px] font-medium text-[#123D2B] hover:underline inline-flex items-center gap-1"
            >
              Shop newest
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
          </div>
        </Reveal>

        {latestProducts.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-5 gap-3.5 sm:gap-5">
            {latestProducts.map((product, idx) => (
              <Reveal key={product.id} delayMs={(idx % 5) * 60}>
                <ProductCard product={product} />
              </Reveal>
            ))}
          </div>
        ) : (
          <div className="border border-[#E8E4DA] bg-white rounded-md p-10 text-center">
            <p className="text-base text-[#515850]">
              No products are published yet. Add products from the Admin
              Dashboard or run the database seed script.
            </p>
          </div>
        )}
      </section>

      {/* 6. WHY SHOP WITH PVN MART? */}
      <section className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 pb-12 sm:pb-14">
        <Reveal variant="scale">
          <div className="rounded-lg border border-[#EAE6DC] bg-white px-5 sm:px-8 py-8 sm:py-9">
            <p className="text-left text-xs sm:text-[13px] font-semibold uppercase tracking-[0.18em] text-[#6B726A] mb-6">
              Why Shop With {settings.store_name}?
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5 lg:gap-6 text-left">
              <div className="flex items-start gap-3.5">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F3F1EA] text-[#123D2B] shrink-0">
                  <Leaf className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-[13px] sm:text-sm font-semibold text-[#202720]">
                    Farm Fresh Quality
                  </h3>
                  <p className="text-xs sm:text-[13px] text-[#6B726A] leading-snug mt-0.5">
                    Direct farmers nunchi fresh ga tisukochina items
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F3F1EA] text-[#123D2B] shrink-0">
                  <Sprout className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-[13px] sm:text-sm font-semibold text-[#202720]">
                    100% Genuine
                  </h3>
                  <p className="text-xs sm:text-[13px] text-[#6B726A] leading-snug mt-0.5">
                    Asalu quality &amp; clear, honest pricing
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F3F1EA] text-[#123D2B] shrink-0">
                  <Truck className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-[13px] sm:text-sm font-semibold text-[#202720]">
                    Local &amp; Srikakulam Delivery
                  </h3>
                  <p className="text-xs sm:text-[13px] text-[#6B726A] leading-snug mt-0.5">
                    Turakapeta, L.N. Peta (532458) &amp; Srikakulam dispatch
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F3F1EA] text-[#123D2B] shrink-0">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-[13px] sm:text-sm font-semibold text-[#202720]">
                    Secure Payments
                  </h3>
                  <p className="text-xs sm:text-[13px] text-[#6B726A] leading-snug mt-0.5">
                    {settings.cod_enabled
                      ? "PhonePe / UPI & Cash on Delivery (COD) available"
                      : "Verified manual UPI checkout"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F3F1EA] text-[#123D2B] shrink-0">
                  <RotateCcw className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-[13px] sm:text-sm font-semibold text-[#202720]">
                    Easy Returns
                  </h3>
                  <p className="text-xs sm:text-[13px] text-[#6B726A] leading-snug mt-0.5">
                    Problem unte 7-day support &amp; easy replacement
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
