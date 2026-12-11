import type { Metadata } from "next";
import Script from "next/script";
import {
  Geist_Mono,
  Noto_Sans_Telugu,
  Playfair_Display,
  Plus_Jakarta_Sans,
} from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/ui/Toaster";
import { getSiteBaseUrl } from "@/lib/seo/public";

const GTM_ID = "GTM-58B6GF34";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const playfairDisplay = Playfair_Display({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
});

const notoSansTelugu = Noto_Sans_Telugu({
  variable: "--font-telugu",
  subsets: ["telugu"],
  weight: ["400", "500", "600", "700"],
});

const geistMono = Geist_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteBaseUrl()),
  title: {
    default:
      "PVN Mart — Fresh Indian Groceries & Pantry Essentials | A to Z Mobile Mart",
    template: "%s | PVN Mart",
  },
  description:
    "Shop fresh produce, aged rice (biyyam), cold-pressed oils, A2 bilona ghee (neyyi), spices, and daily household essentials at PVN Mart — Turakapeta, L.N. Peta Mandal, Srikakulam 532458.",
  keywords: [
    "PVN Mart",
    "A to Z Mobile Mart",
    "Indian grocery store",
    "Srikakulam groceries",
    "L.N. Peta Mandal 532458",
    "Turakapeta grocery delivery",
    "biyyam online",
    "A2 bilona ghee",
    "cold-pressed groundnut oil",
    "fresh vegetables Andhra Pradesh",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "PVN Mart",
    title:
      "PVN Mart — Fresh Indian Groceries & Pantry Essentials | A to Z Mobile Mart",
    description:
      "Handpicked farm produce, aged rice, wood-pressed oils, A2 bilona ghee, spices, and everyday staples delivered fresh from Turakapeta, L.N. Peta Mandal (532458).",
    images: [
      {
        url: "/images/hero-produce.jpg",
        width: 1376,
        height: 768,
        alt: "PVN Mart Fresh Groceries & Pantry Essentials",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "PVN Mart — Fresh Indian Groceries & Pantry Essentials",
    description:
      "Handpicked groceries, wood-pressed oils, grains, spices & fresh produce delivered from Turakapeta, Srikakulam 532458.",
    images: ["/images/hero-produce.jpg"],
  },
  icons: {
    icon: "/app-logo.jpeg",
    apple: "/app-logo.jpeg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${plusJakarta.variable} ${playfairDisplay.variable} ${notoSansTelugu.variable} ${geistMono.variable} h-full`}
    >
      <body className="min-h-full flex flex-col bg-canvas text-ink selection:bg-accent-soft selection:text-accent">
        <noscript>
          <iframe
            src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
          />
        </noscript>
        <Script
          id="gtm-script"
          async
          src={`https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`}
          strategy="beforeInteractive"
        />
        <Script id="gtm-datalayer" strategy="beforeInteractive">
          {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
window.dataLayer.push({'gtm.start': new Date().getTime(), event: 'gtm.js'});`}
        </Script>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
