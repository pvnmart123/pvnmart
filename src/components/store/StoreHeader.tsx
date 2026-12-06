"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ChevronDown,
  Menu,
  Percent,
  Search,
  ShoppingBag,
  Truck,
  User,
  X,
} from "lucide-react";
import type { Category, StoreSettings } from "@/types/database";
import { useCart } from "./CartProvider";
import { formatINR } from "@/lib/format";

interface StoreHeaderProps {
  settings: StoreSettings;
  categories: Category[];
  isAuthenticated: boolean;
}

export function StoreHeader({
  settings,
  categories,
  isAuthenticated,
}: StoreHeaderProps) {
  const router = useRouter();
  const { itemCount, subtotal, hydrated } = useCart();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [categoryMenuOpen, setCategoryMenuOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [scrolled, setScrolled] = React.useState(false);
  const [tickerPaused, setTickerPaused] = React.useState(false);
  const prefersReducedMotion = useReducedMotion();
  const menuRef = React.useRef<HTMLDivElement>(null);

  const shippingTickerText =
    settings.free_shipping_threshold > 0
      ? `Free delivery above ₹${settings.free_shipping_threshold.toLocaleString(
          "en-IN"
        )}  •  Intiki fresh delivery from Turakapeta, L.N. Peta (532458)  •  Standard shipping ${formatINR(
          settings.shipping_charge
        )}`
      : settings.store_tagline;

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  React.useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setCategoryMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    setMobileOpen(false);
    if (trimmed) {
      router.push(`/products?search=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/products");
    }
  };

  return (
    <header
      className={`sticky top-0 z-40 bg-canvas transition-shadow duration-300 ${
        scrolled ? "shadow-[0_10px_28px_-16px_rgba(9,41,29,0.2)]" : ""
      }`}
    >
      {/* 1. Slim Deep-Forest-Green Announcement Bar (pinned at top with scrolling shipping ticker) */}
      <div className="bg-[#09291D] text-white">
        <div className="w-full px-3 sm:px-8 lg:px-12 xl:px-16 min-h-9 py-2 flex items-center justify-between gap-4 text-[11px] sm:text-[13px] leading-snug tracking-wide">
          <div className="hidden lg:flex items-center gap-4 text-white/75 shrink-0">
            <span>{settings.support_hours}</span>
          </div>

          <div
            className="flex-1 min-w-0 max-w-2xl mx-auto overflow-hidden"
            onMouseEnter={() => setTickerPaused(true)}
            onMouseLeave={() => setTickerPaused(false)}
          >
            {prefersReducedMotion ? (
              <div className="flex items-center justify-center gap-1.5 text-center font-medium truncate">
                <Truck className="h-3.5 w-3.5 text-emerald-300 shrink-0" />
                <span className="truncate">{shippingTickerText}</span>
              </div>
            ) : (
              <motion.div
                animate={tickerPaused ? undefined : { x: ["0%", "-50%"] }}
                transition={{
                  repeat: Infinity,
                  repeatType: "loop",
                  duration: 22,
                  ease: "linear",
                }}
                className="flex w-max items-center font-medium whitespace-nowrap"
              >
                <span className="inline-flex items-center gap-2 pr-14">
                  <Truck className="h-3.5 w-3.5 text-emerald-300 shrink-0" />
                  <span>{shippingTickerText}</span>
                </span>
                <span
                  aria-hidden="true"
                  className="inline-flex items-center gap-2 pr-14"
                >
                  <Truck className="h-3.5 w-3.5 text-emerald-300 shrink-0" />
                  <span>{shippingTickerText}</span>
                </span>
              </motion.div>
            )}
          </div>

          <div className="hidden md:flex items-center gap-4 text-white/85 shrink-0">
            <Link href="/orders" className="hover:text-white transition-colors">
              Track Order
            </Link>
            <Link
              href="/policies/shipping"
              className="hover:text-white transition-colors"
            >
              Shipping Info
            </Link>
          </div>
        </div>
      </div>

      {/* 2. Main Header */}
      <div className="border-b border-[#E8E4DA] bg-white">
        <div className="w-full px-3 sm:px-8 lg:px-12 xl:px-16 py-3 sm:py-3.5 flex items-center justify-between gap-2 sm:gap-6">
          {/* Mobile menu trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="lg:hidden -ml-1 p-2 text-[#202720] hover:text-[#123D2B] cursor-pointer"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          {/* PVN Mart Logo + Wordmark */}
          <Link
            href="/"
            className="flex items-center gap-2 sm:gap-3 text-[#202720] hover:opacity-90 transition-opacity shrink-0"
          >
            {settings.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={settings.logo_url}
                alt={settings.store_name}
                className="h-9 w-9 sm:h-12 sm:w-12 rounded-full object-cover border border-[#E8E4DA] bg-white shrink-0 transition-transform duration-300 hover:scale-105"
              />
            ) : null}
            <div className="leading-none">
              <span className="font-editorial text-xl sm:text-[28px] tracking-tight block text-[#123D2B]">
                {settings.store_name}
              </span>
              <span className="text-[9.5px] sm:text-[11px] font-semibold uppercase tracking-[0.14em] text-[#777D75] block mt-0.5">
                A to Z Mobile Mart
              </span>
            </div>
          </Link>

          {/* Centered Search Field (Desktop) */}
          <form
            onSubmit={handleSearch}
            className="hidden md:flex flex-1 max-w-2xl items-center rounded-md border border-[#E8E4DA] bg-[#F8F6F0] overflow-hidden focus-within:border-[#123D2B] transition-colors"
          >
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search rice, biyyam, neyyi, oils..."
              className="h-11 w-full bg-transparent px-4 text-[15px] text-[#202720] placeholder:text-[#777D75] focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Search"
              className="h-11 px-5 bg-[#123D2B] text-white hover:bg-[#09291D] transition-colors flex items-center justify-center cursor-pointer"
            >
              <Search className="h-4 w-4" />
            </button>
          </form>

          {/* Account & Cart Actions */}
          <div className="flex items-center gap-4 sm:gap-7 shrink-0">
            <Link
              href={isAuthenticated ? "/account" : "/login"}
              className="flex items-center gap-2.5 text-[#202720] hover:text-[#123D2B] transition-colors"
            >
              <User className="h-5 w-5 text-[#515850]" />
              <div className="hidden sm:block text-left leading-tight">
                <span className="block text-xs text-[#777D75]">
                  {isAuthenticated ? "Welcome" : "Sign In"}
                </span>
                <span className="block text-sm font-semibold text-[#202720]">
                  Account
                </span>
              </div>
            </Link>

            <Link
              href="/cart"
              className="flex items-center gap-2.5 text-[#202720] hover:text-[#123D2B] transition-colors pr-1"
              aria-label="Shopping cart"
            >
              <div className="relative">
                <ShoppingBag className="h-5 w-5 text-[#515850]" />
                {hydrated && itemCount > 0 && (
                  <motion.span
                    key={itemCount}
                    initial={{ scale: 0.7 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 500, damping: 24 }}
                    className="absolute -top-2 -right-2 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#123D2B] px-1 text-[10px] font-bold text-white tabular-nums"
                  >
                    {itemCount}
                  </motion.span>
                )}
              </div>
              <div className="hidden sm:block text-left leading-tight">
                <span className="block text-xs text-[#777D75]">
                  Your Cart
                </span>
                <span className="block text-sm font-semibold text-[#202720] tabular-nums">
                  {hydrated ? formatINR(subtotal) : "₹0"}
                </span>
              </div>
            </Link>
          </div>
        </div>

        {/* Always-discoverable Mobile Search Bar */}
        <div className="md:hidden px-3 pb-3">
          <form
            onSubmit={handleSearch}
            className="flex items-center rounded-md border border-[#E8E4DA] bg-[#F8F6F0] overflow-hidden focus-within:border-[#123D2B]"
          >
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search groceries, biyyam, neyyi..."
              className="h-10 w-full bg-transparent px-3.5 text-sm text-[#202720] placeholder:text-[#777D75] focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Search"
              className="h-10 px-4 bg-[#123D2B] text-white flex items-center justify-center cursor-pointer"
            >
              <Search className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>

      {/* 3. Category Navigation Bar */}
      <div className="hidden lg:block border-b border-[#E8E4DA] bg-white">
        <div className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 h-13 flex items-center justify-between gap-6">
          <div className="flex items-center gap-6">
            {/* Shop by Category Dropdown */}
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setCategoryMenuOpen((v) => !v)}
                className="inline-flex items-center gap-2 h-9 px-4 rounded-sm bg-[#123D2B] text-white text-[13px] font-medium hover:bg-[#09291D] transition-colors cursor-pointer"
              >
                <Menu className="h-4 w-4" />
                <span>Shop by Category</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    categoryMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              <AnimatePresence>
                {categoryMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute left-0 top-full mt-1.5 w-64 rounded-md border border-[#E8E4DA] bg-white shadow-lg py-2 z-50"
                  >
                    <Link
                      href="/products"
                      onClick={() => setCategoryMenuOpen(false)}
                      className="block px-4 py-2 text-sm font-semibold text-[#202720] hover:bg-[#F8F6F0] transition-colors"
                    >
                      All Products
                    </Link>
                    <div className="my-1 border-t border-[#E8E4DA]" />
                    {categories.map((cat) => (
                      <Link
                        key={cat.id}
                        href={`/products?category=${encodeURIComponent(
                          cat.slug
                        )}`}
                        onClick={() => setCategoryMenuOpen(false)}
                        className="block px-4 py-2 text-sm text-[#515850] hover:bg-[#F8F6F0] hover:text-[#202720] transition-colors"
                      >
                        {cat.name}
                      </Link>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <nav
              aria-label="Store categories"
              className="flex items-center gap-6 text-[13px] xl:text-sm font-medium text-[#515850]"
            >
              <Link
                href="/products"
                className="hover:text-[#123D2B] transition-colors whitespace-nowrap"
              >
                All Products
              </Link>
              {categories.slice(0, 5).map((cat) => (
                <Link
                  key={cat.id}
                  href={`/products?category=${encodeURIComponent(cat.slug)}`}
                  className="hover:text-[#123D2B] transition-colors whitespace-nowrap"
                >
                  {cat.name}
                </Link>
              ))}
            </nav>
          </div>

          <Link
            href="/products?sort=price_asc"
            className="inline-flex items-center gap-1.5 text-[13px] xl:text-sm font-semibold text-[#B94B3C] hover:opacity-85 transition-opacity shrink-0"
          >
            <Percent className="h-4 w-4" />
            Offers
          </Link>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-[#202720]/45"
              onClick={() => setMobileOpen(false)}
            />
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-white border-r border-[#E8E4DA] h-full p-5 overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-4 border-b border-[#E8E4DA]">
                <div className="flex items-center gap-2">
                  {settings.logo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={settings.logo_url}
                      alt={settings.store_name}
                      className="h-8 w-8 rounded-full object-cover border border-[#E8E4DA]"
                    />
                  ) : null}
                  <span className="font-editorial text-xl text-[#123D2B]">
                    {settings.store_name}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="p-1 text-[#777D75] hover:text-[#202720] cursor-pointer"
                  aria-label="Close navigation"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSearch} className="mt-4">
                <div className="flex items-center gap-2 rounded-md border border-[#E8E4DA] bg-[#F8F6F0] px-3 py-2">
                  <Search className="h-4 w-4 text-[#777D75] shrink-0" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search groceries..."
                    className="w-full bg-transparent text-sm focus:outline-none"
                  />
                </div>
              </form>

              <nav className="mt-6 flex flex-col gap-3 text-sm overflow-y-auto">
                <Link
                  href="/products"
                  onClick={() => setMobileOpen(false)}
                  className="py-1.5 font-medium text-[#202720]"
                >
                  All Products
                </Link>
                {categories.map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/products?category=${encodeURIComponent(cat.slug)}`}
                    onClick={() => setMobileOpen(false)}
                    className="py-1.5 text-[#515850] hover:text-[#123D2B]"
                  >
                    {cat.name}
                  </Link>
                ))}
                <hr className="my-2 border-[#E8E4DA]" />
                <Link
                  href={isAuthenticated ? "/orders" : "/login"}
                  onClick={() => setMobileOpen(false)}
                  className="py-1.5 text-[#515850] hover:text-[#123D2B]"
                >
                  {isAuthenticated ? "My Orders" : "Sign In"}
                </Link>
                <Link
                  href={isAuthenticated ? "/account" : "/register"}
                  onClick={() => setMobileOpen(false)}
                  className="py-1.5 text-[#515850] hover:text-[#123D2B]"
                >
                  {isAuthenticated ? "Account & Addresses" : "Create Account"}
                </Link>
              </nav>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </header>
  );
}
