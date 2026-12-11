import type { Metadata } from "next";
import { Suspense } from "react";
import { getPendingUpiVerifications } from "@/lib/data/admin";
import { VerificationQueue } from "@/components/admin/VerificationQueue";
import { Skeleton } from "@/components/ui/Skeleton";

export const metadata: Metadata = {
  title: "UPI Payment Verifications",
  description:
    "Inspect customer UPI payment screenshots and verify or reject pending PVN Mart orders.",
};

async function VerificationsContent() {
  const pendingOrders = await getPendingUpiVerifications();

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.18em] text-ink-muted">
          Payment Reconciliation
        </p>
        <h1 className="mt-1 font-editorial text-3xl text-ink">
          Manual UPI Verifications
        </h1>
        <p className="mt-1 text-xs text-ink-secondary">
          Review customer payment proof screenshots before confirming orders for
          fulfilment.
        </p>
      </div>

      <VerificationQueue initialOrders={pendingOrders} />
    </div>
  );
}

export default function AdminVerificationsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <VerificationsContent />
    </Suspense>
  );
}

