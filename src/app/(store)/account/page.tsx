import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth/guards";
import { getCustomerAddresses, getCustomerProfile } from "@/lib/data/store";
import { AccountManager } from "@/components/store/AccountManager";
import { Skeleton } from "@/components/ui/Skeleton";

export const metadata: Metadata = {
  title: "My Account",
  description:
    "Manage your PVN Mart customer profile and saved delivery addresses.",
  robots: { index: false, follow: false },
};

async function AccountContent() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?redirect=/account");
  }

  const [profile, addresses] = await Promise.all([
    getCustomerProfile(user.id),
    getCustomerAddresses(user.id),
  ]);

  return (
    <AccountManager
      userEmail={user.email ?? ""}
      profile={profile}
      initialAddresses={addresses}
    />
  );
}

export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12">
          <Skeleton className="h-72 w-full" />
        </div>
      }
    >
      <AccountContent />
    </Suspense>
  );
}

