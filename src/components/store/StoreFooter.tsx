import Link from "next/link";
import type { Category, StoreSettings } from "@/types/database";
import { NewsletterForm } from "./NewsletterForm";
import { CopyrightYear } from "./CopyrightYear";

interface StoreFooterProps {
  settings: StoreSettings;
  categories: Category[];
}

export function StoreFooter({ settings, categories }: StoreFooterProps) {
  return (
    <footer className="mt-auto">
      {/* Full-Width Newsletter Banner with Seamless Background Photography */}
      {settings.newsletter_enabled && (
        <div className="relative border-t border-[#E8E4DA] bg-[#FAF8F4] overflow-hidden">
          {/* Seamless Background Image */}
          <div className="absolute inset-0 pointer-events-none">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/hero-staples.jpg"
              alt=""
              aria-hidden="true"
              className="h-full w-full object-cover object-right"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#FAF8F4]/92 via-[#FAF8F4]/78 via-58% to-[#FAF8F4]/20 lg:to-transparent" />
            <div className="md:hidden absolute inset-0 bg-gradient-to-b from-[#FAF8F4]/85 via-[#FAF8F4]/55 to-[#FAF8F4]/30" />
          </div>

          <div className="relative z-10 w-full px-4 sm:px-8 lg:px-12 xl:px-16 py-12 sm:py-14 grid gap-6 md:gap-8 md:grid-cols-12 md:items-center">
            <div className="md:col-span-5 space-y-2.5">
              <h3 className="font-editorial text-3xl sm:text-4xl text-[#202720] leading-tight">
                Fresh ideas, recipes &amp; kotha offers
              </h3>
              <p className="text-sm text-[#3E453D] leading-relaxed">
                Subscribe to our newsletter — Kotha stock, fresh harvests &amp;
                special festival offers gurinchi munduga telusukondi.
              </p>
            </div>

            <div className="md:col-span-5">
              <NewsletterForm />
            </div>
          </div>
        </div>
      )}

      {/* Deep Forest Green Footer (#09291D) */}
      <div className="bg-[#09291D] text-white">
        <div className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 py-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              {settings.logo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={settings.logo_url}
                  alt={settings.store_name}
                  className="h-12 w-12 rounded-full object-cover border border-white/25 bg-white shrink-0"
                />
              ) : null}
              <div>
                <p className="font-editorial text-2xl sm:text-3xl text-white leading-none">
                  {settings.store_name}
                </p>
                <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-white/75 mt-1">
                  A to Z Mobile Mart
                </p>
              </div>
            </div>
            <p className="text-sm text-white/80 leading-relaxed">
              {settings.store_tagline}
            </p>
            <p className="text-xs sm:text-sm text-white/65 leading-relaxed">
              {settings.store_address}
            </p>
          </div>

          <div>
            <h4 className="text-xs sm:text-[13px] font-semibold uppercase tracking-[0.16em] text-white/95">
              Shop
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-white/80">
              <li>
                <Link
                  href="/products"
                  className="hover:text-white transition-colors"
                >
                  All Products
                </Link>
              </li>
              {categories.slice(0, 6).map((cat) => (
                <li key={cat.id}>
                  <Link
                    href={`/products?category=${encodeURIComponent(cat.slug)}`}
                    className="hover:text-white transition-colors"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-xs sm:text-[13px] font-semibold uppercase tracking-[0.16em] text-white/95">
              Customer Service
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-white/80">
              <li>
                <Link
                  href="/orders"
                  className="hover:text-white transition-colors"
                >
                  Track Order
                </Link>
              </li>
              <li>
                <Link
                  href="/policies/shipping"
                  className="hover:text-white transition-colors"
                >
                  Shipping Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/policies/returns"
                  className="hover:text-white transition-colors"
                >
                  Returns &amp; Exchanges
                </Link>
              </li>
              <li>
                <Link
                  href="/policies/privacy"
                  className="hover:text-white transition-colors"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/policies/terms"
                  className="hover:text-white transition-colors"
                >
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs sm:text-[13px] font-semibold uppercase tracking-[0.16em] text-white/95">
              Contact &amp; Support
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-white/80">
              <li>
                <a
                  href={`mailto:${settings.contact_email}`}
                  className="hover:text-white transition-colors"
                >
                  {settings.contact_email}
                </a>
              </li>
              <li>
                <a
                  href={`tel:${settings.contact_phone}`}
                  className="hover:text-white transition-colors"
                >
                  {settings.contact_phone}
                </a>
              </li>
              <li className="text-white/65">{settings.support_hours}</li>
              <li className="pt-2 text-white/85 font-medium">
                {settings.cod_enabled
                  ? "Manual UPI & Cash on Delivery"
                  : "Verified Manual UPI Payments"}
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/15 px-4 sm:px-8 lg:px-12 xl:px-16 py-5">
          <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-2 text-xs sm:text-[13px] text-white/70">
            <p>
              &copy; <CopyrightYear /> {settings.store_name}. All rights
              reserved.
            </p>
            <p>Prices in INR &middot; Proudly Made in India</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
