import type { Metadata } from "next";
import { Suspense } from "react";
import { getStoreSettings } from "@/lib/data/store";
import { getAdminProducts } from "@/lib/data/admin";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { CouponManager } from "@/components/admin/CouponManager";
import { Skeleton } from "@/components/ui/Skeleton";

export const metadata: Metadata = {
  title: "Business Settings",
  description:
    "Configure store branding, UPI details, shipping thresholds, offer banners, discount coupons, and policies.",
};

async function SettingsContent() {
  const [settings, products] = await Promise.all([
    getStoreSettings(),
    getAdminProducts(),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs uppercase tracking-[0.18em] text-ink-muted">
          Configuration
        </p>
        <h1 className="mt-1 font-editorial text-3xl text-ink">
          Business Settings
        </h1>
        <p className="mt-1 text-xs text-ink-secondary">
          Configure store branding, UPI details, shipping rules, offer banners,
          discount coupons, COD options, and store policies.
        </p>
      </div>
      <SettingsForm initial={settings} />
      <CouponManager products={products} />
    </div>
  );
}

export default function AdminSettingsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <SettingsContent />
    </Suspense>
  );
}

