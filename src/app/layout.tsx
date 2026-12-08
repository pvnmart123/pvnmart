import type { Metadata } from "next";
import {
  Geist_Mono,
  Noto_Sans_Telugu,
  Playfair_Display,
  Plus_Jakarta_Sans,
} from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/ui/Toaster";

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
  title: {
    default: "PVN Mart — A to Z Mobile Mart",
    template: "%s | PVN Mart",
  },
  description:
    "PVN Mart (A to Z Mobile Mart) — Fresh groceries, pantry staples, and everyday household essentials.",
  icons: {
    icon: "/app-logo.jpeg",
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
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
