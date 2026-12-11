import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ShieldAlert } from "lucide-react";
import { getAdminRecordForUser, getCurrentUser } from "@/lib/auth/guards";
import {
  getOpenSupportQueryCount,
  getPendingUpiVerifications,
} from "@/lib/data/admin";
import { getStoreSettings } from "@/lib/data/store";
import { AdminShell } from "@/components/admin/AdminShell";
import { Skeleton } from "@/components/ui/Skeleton";

export const metadata: Metadata = {
  title: {
    default: "Merchant Console",
    template: "%s | PVN Mart Admin",
  },
  description:
    "PVN Mart Merchant Console for order fulfilment, UPI verification, catalog management, and store settings.",
  robots: { index: false, follow: false },
};

async function ProtectedAdminContainer({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/admin/login");
  }

  const admin = await getAdminRecordForUser(user.id);
  if (!admin) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center px-4">
        <div className="max-w-md w-full rounded-md border border-hairline bg-surface p-8 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md bg-red-50 text-red-700">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="font-editorial text-2xl text-ink">
            Administrator Access Required
          </h1>
          <p className="text-xs text-ink-secondary leading-relaxed">
            Your signed-in account ({user.email}) is not authorized to access
            the Admin Dashboard.
          </p>
          <div className="pt-2 flex justify-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center h-9 px-4 rounded-md border border-hairline text-xs font-medium text-ink hover:bg-subtle"
            >
              Return to Storefront
            </Link>
            <Link
              href="/admin/login"
              className="inline-flex items-center h-9 px-4 rounded-md bg-accent text-white text-xs font-medium hover:bg-accent-hover"
            >
              Admin Sign In
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const [settings, pendingVerifications, openSupportCount] = await Promise.all([
    getStoreSettings(),
    getPendingUpiVerifications(),
    getOpenSupportQueryCount(),
  ]);

  return (
    <AdminShell
      storeName={settings.store_name}
      logoUrl={settings.logo_url}
      admin={admin}
      adminEmail={user.email ?? ""}
      pendingVerificationCount={pendingVerifications.length}
      openSupportCount={openSupportCount}
    >
      {children}
    </AdminShell>
  );
}

export default function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-canvas p-8">
          <Skeleton className="h-16 w-full mb-6" />
          <Skeleton className="h-96 w-full" />
        </div>
      }
    >
      <ProtectedAdminContainer>{children}</ProtectedAdminContainer>
    </Suspense>
  );
}

