import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ArrowRight, Package } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/guards";
import { getCustomerOrders } from "@/lib/data/store";
import { formatDate, formatINR } from "@/lib/format";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";

export const metadata: Metadata = {
  title: "My Orders",
  description:
    "Track your PVN Mart grocery orders, payment verification status, and delivery updates.",
  robots: { index: false, follow: false },
};

async function OrdersListContent() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?redirect=/orders");
  }

  const orders = await getCustomerOrders(user.id);

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12">
      <div className="border-b border-hairline pb-6 flex items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-ink-muted">
            Order History
          </p>
          <h1 className="mt-1.5 font-editorial text-4xl text-ink">
            My Orders
          </h1>
        </div>
        <Link
          href="/products"
          className="text-xs font-medium text-accent hover:underline"
        >
          Continue shopping
        </Link>
      </div>

      <div className="mt-8">
        {orders.length === 0 ? (
          <EmptyState
            icon={Package}
            title="You have not placed any orders yet"
            description="When you complete a checkout, your order status, payment verification updates, and delivery timeline will appear here."
            actionLabel="Browse Products"
            actionHref="/products"
          />
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <Link
                key={order.id}
                href={`/orders/${order.id}`}
                className="block rounded-md border border-hairline bg-surface p-5 hover:border-ink/35 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-sm font-semibold text-ink">
                        {order.order_number}
                      </span>
                      <OrderStatusBadge status={order.order_status} />
                      <PaymentStatusBadge status={order.payment_status} />
                    </div>
                    <p className="text-xs text-ink-secondary">
                      Placed on {formatDate(order.created_at)} &middot;{" "}
                      {order.payment_method === "upi"
                        ? "Manual UPI"
                        : "Cash on Delivery"}{" "}
                      &middot; {order.items?.length ?? 0}{" "}
                      {(order.items?.length ?? 0) === 1 ? "item" : "items"}
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4">
                    <span className="text-base font-semibold text-ink tabular-nums">
                      {formatINR(Number(order.total_amount))}
                    </span>
                    <ArrowRight className="h-4 w-4 text-ink-muted" />
                  </div>
                </div>

                {order.payment_status === "rejected" && order.rejection_reason && (
                  <div className="mt-3 rounded-sm border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                    <strong>Payment Rejected:</strong> {order.rejection_reason}
                  </div>
                )}
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function OrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12 space-y-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      }
    >
      <OrdersListContent />
    </Suspense>
  );
}

