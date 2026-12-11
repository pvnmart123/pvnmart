import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getAdminOrders } from "@/lib/data/admin";
import { formatDate, formatINR } from "@/lib/format";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";

export const metadata: Metadata = {
  title: "Orders",
  description:
    "Filter, inspect, and update fulfilment statuses across all PVN Mart customer orders.",
};

interface AdminOrdersPageProps {
  searchParams: Promise<{
    search?: string;
    paymentMethod?: string;
    paymentStatus?: string;
    orderStatus?: string;
    dateFrom?: string;
    dateTo?: string;
  }>;
}

async function AdminOrdersContent({
  searchParams,
}: {
  searchParams: AdminOrdersPageProps["searchParams"];
}) {
  const filters = await searchParams;
  const orders = await getAdminOrders(filters);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.18em] text-ink-muted">
          Order Management
        </p>
        <h1 className="mt-1 font-editorial text-3xl text-ink">All Orders</h1>
      </div>

      {/* Filters Bar */}
      <form
        method="get"
        action="/admin/orders"
        className="rounded-md border border-hairline bg-surface p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-6 items-end"
      >
        <div className="lg:col-span-2">
          <label className="block text-[11px] font-medium text-ink-secondary mb-1">
            Search Order ID, Customer or Phone
          </label>
          <input
            type="search"
            name="search"
            defaultValue={filters.search ?? ""}
            placeholder="ORD-..., Name, or Phone"
            className="h-9 w-full rounded-md border border-hairline bg-canvas px-3 text-xs focus:border-accent focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-[11px] font-medium text-ink-secondary mb-1">
            Payment Method
          </label>
          <select
            name="paymentMethod"
            defaultValue={filters.paymentMethod ?? "all"}
            className="h-9 w-full rounded-md border border-hairline bg-canvas px-2.5 text-xs"
          >
            <option value="all">All Methods</option>
            <option value="upi">Manual UPI</option>
            <option value="cod">Cash on Delivery</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-ink-secondary mb-1">
            Payment Status
          </label>
          <select
            name="paymentStatus"
            defaultValue={filters.paymentStatus ?? "all"}
            className="h-9 w-full rounded-md border border-hairline bg-canvas px-2.5 text-xs"
          >
            <option value="all">All</option>
            <option value="pending_verification">Pending Verification</option>
            <option value="pending">Pending (COD)</option>
            <option value="verified">Verified</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-ink-secondary mb-1">
            Order Status
          </label>
          <select
            name="orderStatus"
            defaultValue={filters.orderStatus ?? "all"}
            className="h-9 w-full rounded-md border border-hairline bg-canvas px-2.5 text-xs"
          >
            <option value="all">All Statuses</option>
            <option value="pending_payment_verification">
              Pending Payment Verification
            </option>
            <option value="pending_processing">Pending Processing</option>
            <option value="confirmed">Confirmed</option>
            <option value="packed">Packed</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        <div className="flex gap-2">
          <button
            type="submit"
            className="h-9 flex-1 rounded-md bg-accent text-white text-xs font-medium hover:bg-accent-hover cursor-pointer"
          >
            Apply
          </button>
          <Link
            href="/admin/orders"
            className="h-9 px-3 inline-flex items-center justify-center rounded-md border border-hairline bg-canvas text-xs text-ink-secondary hover:text-ink"
          >
            Reset
          </Link>
        </div>

        <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap gap-3 pt-1">
          <div className="flex items-center gap-2">
            <label className="text-[11px] text-ink-muted">From:</label>
            <input
              type="date"
              name="dateFrom"
              defaultValue={filters.dateFrom ?? ""}
              className="h-8 rounded-md border border-hairline bg-canvas px-2 text-xs"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-[11px] text-ink-muted">To:</label>
            <input
              type="date"
              name="dateTo"
              defaultValue={filters.dateTo ?? ""}
              className="h-8 rounded-md border border-hairline bg-canvas px-2 text-xs"
            />
          </div>
        </div>
      </form>

      {/* Orders Table */}
      <div className="rounded-md border border-hairline bg-surface overflow-hidden">
        {orders.length === 0 ? (
          <div className="p-10 text-center text-sm text-ink-secondary">
            No orders match the current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-hairline bg-canvas text-ink-muted uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3 font-medium">Order ID</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Method</th>
                  <th className="px-4 py-3 font-medium">Payment</th>
                  <th className="px-4 py-3 font-medium">Order Status</th>
                  <th className="px-4 py-3 font-medium text-right">Total</th>
                  <th className="px-4 py-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-canvas/50">
                    <td className="px-4 py-3.5">
                      <span className="font-mono font-semibold text-ink">
                        {order.order_number}
                      </span>
                      <div className="text-[11px] text-ink-muted">
                        {formatDate(order.created_at)}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-ink">
                        {order.customer_name}
                      </div>
                      <div className="text-[11px] text-ink-muted">
                        {order.customer_phone}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 uppercase font-medium text-ink-secondary">
                      {order.payment_method}
                    </td>
                    <td className="px-4 py-3.5">
                      <PaymentStatusBadge status={order.payment_status} />
                    </td>
                    <td className="px-4 py-3.5">
                      <OrderStatusBadge status={order.order_status} />
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold text-ink tabular-nums">
                      {formatINR(Number(order.total_amount))}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="font-medium text-accent hover:underline"
                      >
                        Manage
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AdminOrdersPage({ searchParams }: AdminOrdersPageProps) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <AdminOrdersContent searchParams={searchParams} />
    </Suspense>
  );
}

