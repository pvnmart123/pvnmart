import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  IndianRupee,
  Package,
  ShoppingBag,
} from "lucide-react";
import { getAdminDashboardStats } from "@/lib/data/admin";
import { formatDate, formatINR } from "@/lib/format";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";

export const metadata: Metadata = {
  title: "Dashboard Overview",
  description:
    "Monitor PVN Mart daily orders, pending UPI verifications, revenue, and stock alerts.",
};

async function DashboardOverviewContent() {
  const stats = await getAdminDashboardStats();

  const cards = [
    {
      label: "Verified Revenue",
      value: formatINR(stats.verifiedRevenue),
      icon: IndianRupee,
      tone: "text-accent bg-accent-soft",
      hint: "From verified/paid non-cancelled orders",
    },
    {
      label: "Pending UPI Verifications",
      value: String(stats.pendingVerifications),
      icon: BadgeCheck,
      tone:
        stats.pendingVerifications > 0
          ? "text-amber-800 bg-amber-100"
          : "text-ink-secondary bg-subtle",
      hint: "Requires manual bank reconciliation",
      href: "/admin/verifications",
    },
    {
      label: "Total Orders",
      value: String(stats.totalOrders),
      icon: ShoppingBag,
      tone: "text-ink bg-subtle",
      hint: `${stats.confirmedOrders} confirmed`,
    },
    {
      label: "Pending Fulfilment",
      value: String(stats.pendingFulfilment),
      icon: Package,
      tone: "text-sky-800 bg-sky-100",
      hint: "Confirmed, processing, or packed",
      href: "/admin/orders",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-ink-muted">
            Dashboard
          </p>
          <h1 className="mt-1 font-editorial text-3xl text-ink">
            Store Overview
          </h1>
        </div>
        {stats.pendingVerifications > 0 && (
          <Link
            href="/admin/verifications"
            className="inline-flex items-center gap-2 h-10 px-4 rounded-md bg-amber-700 text-white text-xs font-medium hover:bg-amber-800 transition-colors"
          >
            Review {stats.pendingVerifications} Pending UPI Payment
            {stats.pendingVerifications === 1 ? "" : "s"}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          const inner = (
            <div className="rounded-md border border-hairline bg-surface p-5 space-y-3 hover:border-ink/30 transition-colors h-full">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-ink-secondary">
                  {card.label}
                </span>
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-md ${card.tone}`}
                >
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="text-2xl font-semibold text-ink tabular-nums">
                {card.value}
              </p>
              <p className="text-[11px] text-ink-muted">{card.hint}</p>
            </div>
          );
          return card.href ? (
            <Link key={card.label} href={card.href}>
              {inner}
            </Link>
          ) : (
            <div key={card.label}>{inner}</div>
          );
        })}
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Recent Orders */}
        <section className="lg:col-span-8 rounded-md border border-hairline bg-surface overflow-hidden">
          <div className="flex items-center justify-between border-b border-hairline px-5 py-4">
            <h2 className="text-sm font-semibold text-ink">Recent Orders</h2>
            <Link
              href="/admin/orders"
              className="text-xs font-medium text-accent hover:underline"
            >
              View all orders
            </Link>
          </div>

          {stats.recentOrders.length === 0 ? (
            <div className="p-8 text-center text-sm text-ink-secondary">
              No orders recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-hairline bg-canvas text-ink-muted uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3 font-medium">Order</th>
                    <th className="px-4 py-3 font-medium">Customer</th>
                    <th className="px-4 py-3 font-medium">Payment</th>
                    <th className="px-4 py-3 font-medium">Order Status</th>
                    <th className="px-4 py-3 font-medium text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {stats.recentOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-canvas/60">
                      <td className="px-4 py-3">
                        <Link
                          href={`/admin/orders/${order.id}`}
                          className="font-mono font-semibold text-accent hover:underline"
                        >
                          {order.order_number}
                        </Link>
                        <div className="text-[11px] text-ink-muted">
                          {formatDate(order.created_at)}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-ink">
                          {order.customer_name}
                        </div>
                        <div className="text-[11px] text-ink-muted">
                          {order.customer_phone}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <PaymentStatusBadge status={order.payment_status} />
                      </td>
                      <td className="px-4 py-3">
                        <OrderStatusBadge status={order.order_status} />
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-ink tabular-nums">
                        {formatINR(Number(order.total_amount))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Low Stock Alert */}
        <section className="lg:col-span-4 rounded-md border border-hairline bg-surface overflow-hidden h-fit">
          <div className="flex items-center justify-between border-b border-hairline px-5 py-4">
            <h2 className="text-sm font-semibold text-ink">
              Low-Stock Inventory
            </h2>
            <Link
              href="/admin/products"
              className="text-xs font-medium text-accent hover:underline"
            >
              Manage
            </Link>
          </div>

          {stats.lowStockProducts.length === 0 ? (
            <div className="p-6 text-center space-y-2">
              <CheckCircle2 className="mx-auto h-5 w-5 text-emerald-700" />
              <p className="text-xs text-ink-secondary">
                All active products are sufficiently stocked.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-hairline">
              {stats.lowStockProducts.map((product) => (
                <Link
                  key={product.id}
                  href={`/admin/products/${product.id}/edit`}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-canvas/60"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-ink truncate">
                      {product.name}
                    </p>
                    <p className="text-[11px] text-ink-muted">
                      Threshold: {product.low_stock_threshold}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-xs font-semibold tabular-nums ${
                      product.stock === 0
                        ? "bg-red-50 text-red-800 border border-red-200"
                        : "bg-amber-50 text-amber-800 border border-amber-200"
                    }`}
                  >
                    <AlertTriangle className="h-3 w-3" />
                    {product.stock}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <DashboardOverviewContent />
    </Suspense>
  );
}

