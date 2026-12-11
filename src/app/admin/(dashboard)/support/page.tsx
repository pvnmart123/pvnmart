import type { Metadata } from "next";
import { Suspense } from "react";
import { getAdminSupportQueries } from "@/lib/data/admin";
import { SupportQueriesManager } from "@/components/admin/SupportQueriesManager";
import { Skeleton } from "@/components/ui/Skeleton";

export const metadata: Metadata = {
  title: "Customer Support Queries",
  description:
    "Review and respond to customer questions submitted through the PVN Mart storefront Help widget.",
};

async function SupportQueriesContent() {
  const queries = await getAdminSupportQueries();

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.18em] text-ink-muted">
          Customer Support
        </p>
        <h1 className="mt-1 font-editorial text-3xl text-ink">
          Help Queries
        </h1>
        <p className="mt-1 text-xs text-ink-secondary">
          Review questions submitted by shoppers via the storefront Help widget
          and track resolution status.
        </p>
      </div>

      <SupportQueriesManager initialQueries={queries} />
    </div>
  );
}

export default function AdminSupportPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <SupportQueriesContent />
    </Suspense>
  );
}

