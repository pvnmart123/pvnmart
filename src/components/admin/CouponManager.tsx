"use client";

import * as React from "react";
import { Pause, Play, Plus, Tag, Trash2 } from "lucide-react";
import type { Coupon, Product } from "@/types/database";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { formatINR } from "@/lib/format";
import { useToast } from "@/components/ui/Toaster";

interface CouponManagerProps {
  products: Pick<Product, "id" | "name" | "is_archived">[];
}

export function CouponManager({ products }: CouponManagerProps) {
  const { toast } = useToast();
  const [coupons, setCoupons] = React.useState<Coupon[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [migrationRequired, setMigrationRequired] = React.useState(false);

  const [code, setCode] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [discountPercent, setDiscountPercent] = React.useState("10");
  const [productId, setProductId] = React.useState("");
  const [minOrderAmount, setMinOrderAmount] = React.useState("0");
  const [maxUses, setMaxUses] = React.useState("");
  const [expiresAt, setExpiresAt] = React.useState("");
  const [newUsersOnly, setNewUsersOnly] = React.useState(false);

  const [creating, setCreating] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    fetch("/api/admin/coupons")
      .then((res) => res.json())
      .then((json) => {
        if (!active) return;
        if (json.migrationRequired) {
          setMigrationRequired(true);
          setCoupons([]);
        } else {
          setCoupons(json.coupons ?? []);
        }
      })
      .catch(() => {
        if (active) setError("Failed to load coupons.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setCreating(true);

    try {
      const res = await fetch("/api/admin/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          description: description.trim(),
          discountPercent: Number(discountPercent),
          productId: productId || null,
          minOrderAmount: Number(minOrderAmount || 0),
          newUsersOnly,
          maxUses: maxUses ? Number(maxUses) : null,
          expiresAt: expiresAt || null,
          isActive: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        const msg = json.error ?? "Unable to create coupon.";
        setError(msg);
        toast.error(msg);
        return;
      }

      setCoupons((prev) => [json.coupon, ...prev]);
      setCode("");
      setDescription("");
      setDiscountPercent("10");
      setProductId("");
      setMinOrderAmount("0");
      setMaxUses("");
      setExpiresAt("");
      setNewUsersOnly(false);
      const msg = `Coupon "${json.coupon.code}" created successfully.`;
      setSuccess(msg);
      toast.success(msg);
    } catch {
      const msg = "Network error while creating coupon.";
      setError(msg);
      toast.error(msg);
    } finally {
      setCreating(false);
    }
  };

  const toggleActive = async (coupon: Coupon) => {
    setBusyId(coupon.id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/coupons/${coupon.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !coupon.is_active }),
      });
      const json = await res.json();
      if (!res.ok) {
        const msg = json.error ?? "Unable to update coupon status.";
        setError(msg);
        toast.error(msg);
        return;
      }
      setCoupons((prev) =>
        prev.map((c) =>
          c.id === coupon.id ? { ...c, is_active: json.coupon.is_active } : c
        )
      );
      toast.info(
        `Coupon "${coupon.code}" ${json.coupon.is_active ? "activated" : "paused"}.`
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (coupon: Coupon) => {
    setBusyId(coupon.id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/coupons/${coupon.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        const msg = json?.error ?? "Unable to delete coupon.";
        setError(msg);
        toast.error(msg);
        return;
      }
      setCoupons((prev) => prev.filter((c) => c.id !== coupon.id));
      toast.info(`Deleted coupon "${coupon.code}".`);
    } finally {
      setBusyId(null);
    }
  };

  const activeProducts = products.filter((p) => !p.is_archived);

  return (
    <section className="rounded-md border border-hairline bg-surface p-6 space-y-5 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-ink flex items-center gap-2">
            <Tag className="h-4 w-4 text-accent" />
            Discount Coupons &amp; Product Offers
          </h2>
          <p className="mt-1 text-xs text-ink-secondary">
            Create percentage discount codes for all store items or specific
            products, and optionally restrict them to first-time customers.
          </p>
        </div>
      </div>

      {migrationRequired && (
        <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          Run <code>supabase/migrations/0006_coupons_and_offer_banner.sql</code>{" "}
          in Supabase SQL Editor to enable coupon creation and checkout discount
          tracking.
        </div>
      )}

      {/* Create Coupon Form */}
      <form
        onSubmit={handleCreate}
        className="rounded-md border border-hairline bg-canvas p-4 sm:p-5 space-y-4"
      >
        <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-ink">
          Create New Coupon
        </h3>

        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-ink mb-1">
              Coupon Code *
            </label>
            <input
              required
              minLength={2}
              maxLength={32}
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="e.g. WELCOME10"
              className="h-10 w-full rounded-md border border-hairline bg-surface px-3 text-sm font-mono uppercase"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-ink mb-1">
              Discount Percentage (%) *
            </label>
            <input
              type="number"
              min="1"
              max="90"
              step="1"
              required
              value={discountPercent}
              onChange={(e) => setDiscountPercent(e.target.value)}
              className="h-10 w-full rounded-md border border-hairline bg-surface px-3 text-sm tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-ink mb-1">
              Applies To Product
            </label>
            <select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="h-10 w-full rounded-md border border-hairline bg-surface px-2.5 text-sm"
            >
              <option value="">All Store Products</option>
              {activeProducts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-ink mb-1">
              Min Order Amount (₹)
            </label>
            <input
              type="number"
              min="0"
              step="1"
              value={minOrderAmount}
              onChange={(e) => setMinOrderAmount(e.target.value)}
              className="h-10 w-full rounded-md border border-hairline bg-surface px-3 text-sm tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-ink mb-1">
              Max Uses (Optional)
            </label>
            <input
              type="number"
              min="1"
              value={maxUses}
              onChange={(e) => setMaxUses(e.target.value)}
              placeholder="Unlimited"
              className="h-10 w-full rounded-md border border-hairline bg-surface px-3 text-sm tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-ink mb-1">
              Expiry Date (Optional)
            </label>
            <input
              type="datetime-local"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="h-10 w-full rounded-md border border-hairline bg-surface px-3 text-xs"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 items-center">
          <div>
            <label className="block text-xs font-medium text-ink mb-1">
              Description (Optional)
            </label>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. 10% off Sona Masoori / First order welcome"
              className="h-10 w-full rounded-md border border-hairline bg-surface px-3 text-sm"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-ink pt-4 cursor-pointer">
            <input
              type="checkbox"
              checked={newUsersOnly}
              onChange={(e) => setNewUsersOnly(e.target.checked)}
              className="accent-accent"
            />
            New users only (valid on customer&apos;s first non-cancelled order)
          </label>
        </div>

        {error && (
          <p className="rounded-sm border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
            {error}
          </p>
        )}
        {success && (
          <p className="rounded-sm border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
            {success}
          </p>
        )}

        <Button type="submit" size="md" loading={creating} disabled={migrationRequired}>
          <Plus className="h-4 w-4" />
          Add Coupon
        </Button>
      </form>

      {/* Active & Past Coupons List */}
      <div className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-ink">
          Configured Coupons ({coupons.length})
        </h3>

        {loading ? (
          <p className="text-xs text-ink-muted py-4">Loading coupons...</p>
        ) : coupons.length === 0 ? (
          <p className="text-xs text-ink-muted py-4">
            No coupons configured yet. Create your first code above.
          </p>
        ) : (
          <div className="divide-y divide-hairline rounded-md border border-hairline">
            {coupons.map((c) => (
              <div
                key={c.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-semibold text-ink bg-canvas border border-hairline px-2 py-0.5 rounded">
                      {c.code}
                    </span>
                    <Badge tone="success">
                      {Number(c.discount_percent)}% OFF
                    </Badge>
                    {c.new_users_only && (
                      <Badge tone="warning">New Users Only</Badge>
                    )}
                    <Badge tone={c.is_active ? "info" : "neutral"}>
                      {c.is_active ? "Active" : "Paused"}
                    </Badge>
                  </div>
                  <p className="text-xs text-ink-secondary">
                    Applies to:{" "}
                    <strong className="text-ink">
                      {c.product_name || "All Store Products"}
                    </strong>
                    {Number(c.min_order_amount) > 0
                      ? ` · Min order ${formatINR(Number(c.min_order_amount))}`
                      : ""}
                    {c.max_uses
                      ? ` · Used ${c.used_count}/${c.max_uses}`
                      : ` · Used ${c.used_count} times`}
                  </p>
                  {c.description && (
                    <p className="text-[11px] text-ink-muted">{c.description}</p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={busyId === c.id}
                    onClick={() => toggleActive(c)}
                  >
                    {c.is_active ? (
                      <>
                        <Pause className="h-3.5 w-3.5" /> Pause
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" /> Activate
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={busyId === c.id}
                    onClick={() => handleDelete(c)}
                    className="text-red-700 hover:text-red-800 hover:bg-red-50"
                    aria-label={`Delete coupon ${c.code}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
