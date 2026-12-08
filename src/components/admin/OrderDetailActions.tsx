"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye } from "lucide-react";
import type { Order, OrderStatus } from "@/types/database";
import {
  ALLOWED_ORDER_TRANSITIONS,
  ORDER_STATUS_LABELS,
} from "@/lib/orders/state-machine";
import { Button } from "@/components/ui/Button";
import { OrderStatusBadge } from "@/components/ui/Badge";
import { useToast } from "@/components/ui/Toaster";

export function OrderDetailActions({ order }: { order: Order }) {
  const router = useRouter();
  const { toast } = useToast();
  const allowedNext = (ALLOWED_ORDER_TRANSITIONS[order.order_status] ?? []).filter(
    (target) => {
      if (
        order.payment_method === "upi" &&
        ["confirmed", "packed", "shipped", "delivered"].includes(target) &&
        order.payment_status !== "verified"
      ) {
        return false;
      }
      return true;
    }
  );

  const [selectedStatus, setSelectedStatus] = React.useState<OrderStatus | "">(
    ""
  );
  const effectiveStatus = allowedNext.includes(selectedStatus as OrderStatus)
    ? (selectedStatus as OrderStatus)
    : "";
  const [markCodPaid, setMarkCodPaid] = React.useState(false);
  const [note, setNote] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [signedProofUrl, setSignedProofUrl] = React.useState<string | null>(
    null
  );
  const [loadingProof, setLoadingProof] = React.useState(false);

  const handleStatusSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveStatus) return;
    setError(null);
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderStatus: effectiveStatus,
          markCodPaid,
          note: note.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        const msg = json.error ?? "Unable to update order status.";
        setError(msg);
        toast.error(msg);
        return;
      }
      const nextLabel = ORDER_STATUS_LABELS[effectiveStatus] ?? effectiveStatus;
      setNote("");
      setMarkCodPaid(false);
      setSelectedStatus("");
      toast.success(`Order status updated to "${nextLabel}".`);
      router.refresh();
    } catch {
      const msg = "Network error while updating status.";
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const revealProof = async () => {
    const path = order.payment_submission?.screenshot_path;
    if (!path) return;
    setLoadingProof(true);
    try {
      const res = await fetch(
        `/api/admin/payment-proof?path=${encodeURIComponent(path)}`
      );
      const json = await res.json();
      if (res.ok && json.signedUrl) {
        setSignedProofUrl(json.signedUrl);
      }
    } finally {
      setLoadingProof(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Payment Proof Link / Review */}
      {order.payment_method === "upi" && (
        <div className="rounded-md border border-hairline bg-surface p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-ink">
              UPI Payment Evidence
            </h3>
            {order.payment_status === "pending_verification" && (
              <Link
                href="/admin/verifications"
                className="text-xs font-medium text-accent hover:underline"
              >
                Open Verification Queue &rarr;
              </Link>
            )}
          </div>

          {order.payment_submission?.utr_reference && (
            <p className="text-xs text-ink-secondary">
              UTR:{" "}
              <span className="font-mono font-semibold text-ink">
                {order.payment_submission.utr_reference}
              </span>
            </p>
          )}

          {order.payment_submission?.screenshot_path && (
            <div>
              {signedProofUrl ? (
                <a href={signedProofUrl} target="_blank" rel="noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={signedProofUrl}
                    alt="UPI Payment Proof"
                    className="max-h-64 rounded-sm border border-hairline object-contain"
                  />
                </a>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  loading={loadingProof}
                  onClick={revealProof}
                >
                  <Eye className="h-3.5 w-3.5" />
                  View Signed Screenshot (60s)
                </Button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Fulfilment Status Controls */}
      <div className="rounded-md border border-hairline bg-surface p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-ink">
            Update Fulfilment Status
          </h3>
          <OrderStatusBadge status={order.order_status} />
        </div>

        {order.payment_method === "upi" &&
        order.payment_status === "pending_verification" ? (
          <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-sm p-3">
            This UPI order must be verified or rejected in{" "}
            <Link href="/admin/verifications" className="underline font-semibold">
              UPI Verifications
            </Link>{" "}
            before fulfilment.
          </p>
        ) : allowedNext.length === 0 ? (
          <p className="text-xs text-ink-muted">
            Order is in a terminal state (
            {ORDER_STATUS_LABELS[order.order_status]}).
          </p>
        ) : (
          <form onSubmit={handleStatusSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                Change Status To
              </label>
              <select
                value={effectiveStatus}
                onChange={(e) =>
                  setSelectedStatus((e.target.value as OrderStatus) || "")
                }
                className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm focus:border-accent focus:outline-none"
              >
                <option value="">Select next status...</option>
                {allowedNext.map((status) => (
                  <option key={status} value={status}>
                    {ORDER_STATUS_LABELS[status]}
                  </option>
                ))}
              </select>
            </div>

            {order.payment_method === "cod" &&
              order.payment_status === "pending" &&
              effectiveStatus === "delivered" && (
                <label className="flex items-center gap-2 text-xs text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={markCodPaid}
                    onChange={(e) => setMarkCodPaid(e.target.checked)}
                    className="accent-accent"
                  />
                  Mark COD cash collected / verified upon delivery
                </label>
              )}

            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                Internal / Audit Note (Optional)
              </label>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Dispatched via courier AWB #12345"
                className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm focus:border-accent focus:outline-none"
              />
            </div>

            {error && <p className="text-xs text-red-700">{error}</p>}

            <Button
              type="submit"
              loading={saving}
              disabled={!effectiveStatus}
              className="w-full"
            >
              Update Order Status
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}

