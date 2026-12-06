"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

interface AuthBackdropProps {
  children: React.ReactNode;
  imageSrc?: string;
  subtitle?: string;
  panelEyebrow?: string;
  panelTitle?: string;
  panelSubtitle?: string;
  footerNote?: string;
}

/**
 * Split-screen layout shared by customer auth (/login, /register) and admin login (/admin/login):
 * bespoke photography panel on the left, clean ivory-bordered form surface on the right.
 */
export function AuthBackdrop({
  children,
  imageSrc,
  subtitle = "A to Z Mobile Mart · Turakapeta",
  panelEyebrow,
  panelTitle,
  panelSubtitle,
  footerNote = "Fresh everyday groceries · Intiki nammakamaina delivery",
}: AuthBackdropProps) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith("/admin");

  const resolvedImage =
    imageSrc ?? (isAdmin ? "/images/auth-admin.jpg" : "/images/auth-customer.jpg");

  const resolvedEyebrow =
    panelEyebrow ??
    (isAdmin
      ? "Merchant Console · 532458"
      : pathname === "/register"
        ? "Intiki Fresh Groceries · Kotha Account"
        : "PVN Mart · Turakapeta");

  const resolvedTitle =
    panelTitle ??
    (isAdmin
      ? "Pure staples, daily orders & store control."
      : pathname === "/register"
        ? "మీ ఇంటి రోజువారీ అవసరాలు, delivered fresh."
        : "Good groceries. Intiki nammakam tho.");

  const resolvedPanelSubtitle =
    panelSubtitle ??
    (isAdmin
      ? "Manage products, verify UPI payments, and answer customer queries from Turakapeta, L.N. Peta Mandal."
      : "Handpicked grains, wood-pressed oils, spices & farm produce from Turakapeta, L.N. Peta (532458).");

  return (
    <div className="min-h-screen w-full bg-[#F8F6F0] lg:grid lg:grid-cols-2">
      {/* Left column: bespoke portrait photograph */}
      <aside className="relative h-56 sm:h-72 lg:sticky lg:top-0 lg:h-screen w-full overflow-hidden bg-[#09291D]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={resolvedImage}
          alt={isAdmin ? "PVN Mart spice jars and rice inventory" : "Fresh South Indian groceries, greens, and wood-pressed oil"}
          className="h-full w-full object-cover object-center"
        />

        {/* Subtle bottom scrim so photography shines in upper 70% while text stays readable */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09291D]/90 via-[#09291D]/20 to-transparent"
        />

        <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7 lg:p-10 text-white">
          <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.18em] text-[#DCE8DD]">
            {resolvedEyebrow}
          </p>
          <h2 className="mt-1.5 font-editorial text-xl sm:text-2xl lg:text-3xl leading-snug text-white max-w-md">
            {resolvedTitle}
          </h2>
          <p className="mt-1.5 hidden sm:block text-xs lg:text-sm text-[#DCE8DD]/95 max-w-md leading-relaxed">
            {resolvedPanelSubtitle}
          </p>
        </div>
      </aside>

      {/* Right column: crisp brand header + form card */}
      <div className="flex min-h-[calc(100vh-14rem)] lg:min-h-screen flex-col items-center justify-center bg-[#F8F6F0] px-4 py-8 sm:px-8 lg:px-12 xl:px-16">
        <div className="w-full max-w-md space-y-6">
          <Link
            href="/"
            className="inline-flex items-center gap-3 text-[#202720] hover:opacity-90 transition-opacity"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/app-logo.jpeg"
              alt="PVN Mart"
              className="h-10 w-10 rounded-full object-cover border border-[#E8E4DA] bg-white shadow-xs"
            />
            <span className="leading-none">
              <span className="font-editorial text-2xl tracking-tight block text-[#123D2B]">
                PVN Mart
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#777D75] block mt-0.5">
                {subtitle}
              </span>
            </span>
          </Link>

          <main className="w-full">{children}</main>

          {footerNote && (
            <p className="text-center text-xs text-[#777D75]">
              {footerNote}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
