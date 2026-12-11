import type { Metadata } from "next";
import { Suspense } from "react";
import { getStoreSettings } from "@/lib/data/store";
import { CartView } from "@/components/store/CartView";
import { Skeleton } from "@/components/ui/Skeleton";

export const metadata: Metadata = {
  title: "Shopping Cart",
  description:
    "Review items in your PVN Mart shopping cart, apply available coupons, and proceed to checkout.",
  robots: { index: false, follow: false },
};

async function CartContainer() {
  const settings = await getStoreSettings();
  return <CartView settings={settings} />;
}

export default function CartPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12">
          <Skeleton className="h-72 w-full" />
        </div>
      }
    >
      <CartContainer />
    </Suspense>
  );
}

