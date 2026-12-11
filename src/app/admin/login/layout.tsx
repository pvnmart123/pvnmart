import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Admin Sign In | PVN Mart",
  description:
    "Sign in to the PVN Mart Merchant Console to manage products, UPI payment verifications, and orders.",
  robots: { index: false, follow: false },
};

export default function AdminLoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}

