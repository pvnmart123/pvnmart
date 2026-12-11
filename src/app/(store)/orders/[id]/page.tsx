import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth/guards";
import { getCustomerOrderById } from "@/lib/data/store";
import { formatDateTime, formatINR } from "@/lib/format";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/ui/Badge";
import { OrderTimeline } from "@/components/store/OrderTimeline";
import { Skeleton } from "@/components/ui/Skeleton";

export const metadata: Metadata = {
  title: "Order Details",
  description:
    "View itemized receipt, UPI verification progress, and live delivery status for your PVN Mart order.",
  robots: { index: false, follow: false },
};

async function OrderDetailContent({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ submitted?: string }>;
}) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const submitted = sp.submitted === "1";

  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login?redirect=/orders/${id}`);
  }

  const order = await getCustomerOrderById(id, user.id);
  if (!order) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <Link
        href="/orders"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to my orders
      </Link>

      {/* Submission Banner */}
      {submitted && order.payment_method === "upi" && (
        <div className="rounded-md border border-amber-200 bg-amber-50 p-5 flex items-start gap-3">
          <Clock className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-sm font-semibold text-amber-950">
              Order Submitted — Payment Verification Pending
            </h2>
            <p className="mt-1 text-xs text-amber-900 leading-relaxed">
              We have received your order{" "}
              <strong className="font-mono">{order.order_number}</strong> and
              your UPI payment proof. Our team will verify the transaction
              against our bank/UPI settlement records before confirming
              dispatch.
            </p>
          </div>
        </div>
      )}

      {submitted && order.payment_method === "cod" && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 p-5 flex items-start gap-3">
          <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-sm font-semibold text-emerald-950">
              Order Placed Successfully
            </h2>
            <p className="mt-1 text-xs text-emerald-900 leading-relaxed">
              Your Cash on Delivery order{" "}
              <strong className="font-mono">{order.order_number}</strong> has
              been recorded. Pay {formatINR(Number(order.total_amount))} upon
              delivery.
            </p>
          </div>
        </div>
      )}

      {/* Rejected Payment Notice */}
      {order.payment_status === "rejected" && (
        <div className="rounded-md border border-red-200 bg-red-50 p-5 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-red-700 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-sm font-semibold text-red-950">
              UPI Payment Rejected
            </h2>
            <p className="mt-1 text-xs text-red-900 leading-relaxed">
              <strong>Reason:</strong>{" "}
              {order.rejection_reason ||
                "Payment could not be matched with settlement records."}
            </p>
            <p className="mt-1.5 text-xs text-red-800">
              This order remains unconfirmed. Please place a new order with
              verified payment details or contact support.
            </p>
          </div>
        </div>
      )}

      {/* Header Summary */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-hairline pb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-ink-muted">
            Order Reference
          </p>
          <h1 className="mt-1 font-mono text-2xl sm:text-3xl font-semibold text-ink">
            {order.order_number}
          </h1>
          <p className="mt-1 text-xs text-ink-secondary">
            Placed on {formatDateTime(order.created_at)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <OrderStatusBadge status={order.order_status} />
          <PaymentStatusBadge status={order.payment_status} />
        </div>
      </div>

      {/* Progression Timeline */}
      <OrderTimeline
        orderStatus={order.order_status}
        paymentMethod={order.payment_method}
        paymentStatus={order.payment_status}
      />

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Ordered Items */}
        <section className="lg:col-span-7 rounded-md border border-hairline bg-surface p-6 space-y-4">
          <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-ink">
            Ordered Items
          </h2>

          <div className="divide-y divide-hairline">
            {(order.items ?? []).map((item) => (
              <div
                key={item.id}
                className="py-4 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="h-16 w-14 shrink-0 overflow-hidden rounded-sm border border-hairline bg-subtle">
                    {item.product_image_snapshot ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.product_image_snapshot}
                        alt={item.product_name_snapshot}
                        className="h-full w-full object-cover"
                      />
                    ) : null}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink truncate">
                      {item.product_name_snapshot}
                    </p>
                    <p className="text-xs text-ink-secondary tabular-nums mt-0.5">
                      {formatINR(Number(item.unit_price_snapshot))} &times;{" "}
                      {item.quantity}
                    </p>
                  </div>
                </div>

                <p className="text-sm font-semibold text-ink tabular-nums shrink-0">
                  {formatINR(Number(item.line_total))}
                </p>
              </div>
            ))}
          </div>

          <div className="border-t border-hairline pt-4 space-y-2 text-sm">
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
              <span className="tabular-nums text-base">
                {formatINR(Number(order.total_amount))}
              </span>
            </div>
          </div>
        </section>

        {/* Shipping & Payment Details */}
        <aside className="lg:col-span-5 space-y-6">
          <div className="rounded-md border border-hairline bg-surface p-6 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-ink">
              Delivery Details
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
                Note: {order.order_notes}
              </p>
            )}
          </div>

          <div className="rounded-md border border-hairline bg-surface p-6 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-ink">
              Payment Information
            </h2>
            <div className="flex justify-between text-xs">
              <span className="text-ink-secondary">Method</span>
              <span className="font-medium text-ink">
                {order.payment_method === "upi"
                  ? "Manual UPI Transfer"
                  : "Cash on Delivery"}
              </span>
            </div>
            {order.payment_submission?.utr_reference && (
              <div className="flex justify-between text-xs">
                <span className="text-ink-secondary">UTR / Reference</span>
                <span className="font-mono font-medium text-ink">
                  {order.payment_submission.utr_reference}
                </span>
              </div>
            )}
            {order.payment_submission?.verified_at && (
              <div className="flex justify-between text-xs">
                <span className="text-ink-secondary">Reviewed On</span>
                <span className="text-ink">
                  {formatDateTime(order.payment_submission.verified_at)}
                </span>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function OrderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ submitted?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12">
          <Skeleton className="h-96 w-full" />
        </div>
      }
    >
      <OrderDetailContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

