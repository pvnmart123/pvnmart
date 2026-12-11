import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { getAdminOrderById } from "@/lib/data/admin";
import { formatDateTime, formatINR } from "@/lib/format";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/ui/Badge";
import { OrderDetailActions } from "@/components/admin/OrderDetailActions";
import { Skeleton } from "@/components/ui/Skeleton";

export const metadata: Metadata = {
  title: "Order Fulfilment Details",
  description:
    "Verify payment proof, review customer shipping info, and advance order status.",
};

async function AdminOrderDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = await getAdminOrderById(id);
  if (!order) notFound();

  return (
    <div className="space-y-8">
      <Link
        href="/admin/orders"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to orders
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-hairline pb-5">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-ink-muted">
            Order Details
          </p>
          <h1 className="mt-1 font-mono text-2xl sm:text-3xl font-semibold text-ink">
            {order.order_number}
          </h1>
          <p className="mt-1 text-xs text-ink-secondary">
            Created {formatDateTime(order.created_at)} &middot;{" "}
            {order.payment_method.toUpperCase()}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <OrderStatusBadge status={order.order_status} />
          <PaymentStatusBadge status={order.payment_status} />
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Items, Customer Address & Audit Log */}
        <div className="lg:col-span-7 space-y-6">
          <section className="rounded-md border border-hairline bg-surface p-6 space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-ink">
              Ordered Items
            </h2>

            <div className="divide-y divide-hairline">
              {(order.items ?? []).map((item) => (
                <div
                  key={item.id}
                  className="py-3.5 flex items-center justify-between gap-4 text-sm"
                >
                  <div>
                    <p className="font-medium text-ink">
                      {item.product_name_snapshot}
                    </p>
                    <p className="text-xs text-ink-muted tabular-nums">
                      {formatINR(Number(item.unit_price_snapshot))} &times;{" "}
                      {item.quantity}
                    </p>
                  </div>
                  <p className="font-semibold text-ink tabular-nums">
                    {formatINR(Number(item.line_total))}
                  </p>
                </div>
              ))}
            </div>

            <div className="border-t border-hairline pt-4 space-y-1.5 text-sm">
              <div className="flex justify-between text-ink-secondary">
                <span>Subtotal</span>
                <span className="tabular-nums text-ink">
                  {formatINR(Number(order.subtotal_amount))}
                </span>
              </div>
              {Number(order.discount_amount ?? 0) > 0 && (
                <div className="flex justify-between text-emerald-800 font-medium">
                  <span>
                    Coupon Discount{order.coupon_code ? ` (${order.coupon_code})` : ""}
                  </span>
                  <span className="tabular-nums">
                    -{formatINR(Number(order.discount_amount))}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-ink-secondary">
                <span>Shipping</span>
                <span className="tabular-nums text-ink">
                  {formatINR(Number(order.shipping_amount))}
                </span>
              </div>
              <div className="flex justify-between font-semibold text-ink pt-2 border-t border-hairline">
                <span>Total</span>
                <span className="tabular-nums">
                  {formatINR(Number(order.total_amount))}
                </span>
              </div>
            </div>
          </section>

          <section className="rounded-md border border-hairline bg-surface p-6 space-y-2">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-ink">
              Customer &amp; Delivery Address
            </h2>
            <p className="text-sm font-medium text-ink">
              {order.customer_name}
            </p>
            <p className="text-xs text-ink-secondary">{order.customer_phone}</p>
            {order.customer_email && (
              <p className="text-xs text-ink-secondary">
                {order.customer_email}
              </p>
            )}
            <p className="text-xs text-ink-secondary leading-relaxed pt-1">
              {order.shipping_address_line1}
              {order.shipping_address_line2
                ? `, ${order.shipping_address_line2}`
                : ""}
              <br />
              {order.shipping_city}, {order.shipping_state}{" "}
              {order.shipping_postal_code}
            </p>
            {order.order_notes && (
              <p className="text-xs text-ink-muted pt-1">
                Customer Note: {order.order_notes}
              </p>
            )}
          </section>

          {/* Administrative Audit Trail */}
          <section className="rounded-md border border-hairline bg-surface p-6 space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-ink">
              Administrative &amp; Status History
            </h2>
            <div className="space-y-3">
              {(order.status_history ?? []).map((entry) => (
                <div
                  key={entry.id}
                  className="border-l-2 border-hairline pl-3.5 py-0.5 text-xs space-y-0.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-ink capitalize">
                      {entry.action.replace(/_/g, " ")} ({entry.actor_role})
                    </span>
                    <span className="text-[11px] text-ink-muted">
                      {formatDateTime(entry.created_at)}
                    </span>
                  </div>
                  {(entry.from_order_status || entry.to_order_status) && (
                    <p className="text-ink-secondary">
                      Order:{" "}
                      {entry.from_order_status
                        ? `${entry.from_order_status} → `
                        : ""}
                      {entry.to_order_status}
                    </p>
                  )}
                  {(entry.from_payment_status || entry.to_payment_status) && (
                    <p className="text-ink-secondary">
                      Payment:{" "}
                      {entry.from_payment_status
                        ? `${entry.from_payment_status} → `
                        : ""}
                      {entry.to_payment_status}
                    </p>
                  )}
                  {entry.note && (
                    <p className="text-ink-muted italic">{entry.note}</p>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right: Actions */}
        <div className="lg:col-span-5">
          <OrderDetailActions order={order} />
        </div>
      </div>
    </div>
  );
}

export default function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <AdminOrderDetailContent params={params} />
    </Suspense>
  );
}

