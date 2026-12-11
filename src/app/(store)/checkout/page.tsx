import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth/guards";
import {
  getCustomerAddresses,
  getCustomerProfile,
  getStoreSettings,
} from "@/lib/data/store";
import { CheckoutForm } from "@/components/store/CheckoutForm";
import { Skeleton } from "@/components/ui/Skeleton";

export const metadata: Metadata = {
  title: "Checkout — Delivery & Payment",
  description:
    "Enter your delivery details, apply a coupon code, and pay via UPI or Cash on Delivery on PVN Mart.",
  robots: { index: false, follow: false },
};

async function CheckoutContainer() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?redirect=/checkout");
  }

  const [settings, profile, addresses] = await Promise.all([
    getStoreSettings(),
    getCustomerProfile(user.id),
    getCustomerAddresses(user.id),
  ]);

  return (
    <CheckoutForm
      settings={settings}
      profile={profile}
      userEmail={user.email ?? null}
      savedAddresses={addresses}
    />
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12">
          <Skeleton className="h-96 w-full" />
        </div>
      }
    >
      <CheckoutContainer />
    </Suspense>
  );
}

