"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BadgeCheck,
  CheckCircle2,
  Eye,
  RefreshCw,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import type { Order } from "@/types/database";
import { formatDateTime, formatINR } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/EmptyState";
import { useToast } from "@/components/ui/Toaster";

export function VerificationQueue({
  initialOrders,
}: {
  initialOrders: Order[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [orders, setOrders] = React.useState<Order[]>(initialOrders);
  const [signedUrls, setSignedUrls] = React.useState<Record<string, string>>({});
  const [loadingProof, setLoadingProof] = React.useState<Record<string, boolean>>({});
  const [proofErrors, setProofErrors] = React.useState<Record<string, string>>({});

  // Confirmation modal state
  const [modalState, setModalState] = React.useState<{
    mode: "verify" | "reject";
    order: Order;
  } | null>(null);
  const [noteOrReason, setNoteOrReason] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [actionError, setActionError] = React.useState<string | null>(null);

  const fetchSignedProof = async (orderId: string, screenshotPath: string) => {
    setLoadingProof((prev) => ({ ...prev, [orderId]: true }));
    setProofErrors((prev) => ({ ...prev, [orderId]: "" }));

    try {
      const res = await fetch(
        `/api/admin/payment-proof?path=${encodeURIComponent(screenshotPath)}`
      );
      const json = await res.json();
      if (!res.ok || !json.signedUrl) {
        setProofErrors((prev) => ({
          ...prev,
          [orderId]: json.error ?? "Failed to load screenshot.",
        }));
        return;
      }
      setSignedUrls((prev) => ({ ...prev, [orderId]: json.signedUrl }));
    } catch {
      setProofErrors((prev) => ({
        ...prev,
        [orderId]: "Network error fetching signed URL.",
      }));
    } finally {
      setLoadingProof((prev) => ({ ...prev, [orderId]: false }));
    }
  };

  const openModal = (mode: "verify" | "reject", order: Order) => {
    setActionError(null);
    setNoteOrReason("");
    setModalState({ mode, order });
  };

  const handleConfirmAction = async () => {
    if (!modalState) return;
    setActionError(null);

    if (modalState.mode === "reject" && noteOrReason.trim().length < 3) {
      setActionError(
        "Please enter a clear rejection reason (at least 3 characters) visible to the customer."
      );
      return;
    }

    setSubmitting(true);
    try {
      const payload =
        modalState.mode === "verify"
          ? { action: "verify", note: noteOrReason.trim() || undefined }
          : { action: "reject", reason: noteOrReason.trim() };

      const res = await fetch(
        `/api/admin/verifications/${modalState.order.id}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const json = await res.json();

      if (!res.ok) {
        const msg = json.error ?? "Failed to update verification status.";
        setActionError(msg);
        toast.error(msg);
        return;
      }

      toast.success(
        modalState.mode === "verify"
          ? `Payment verified for Order ${modalState.order.order_number}.`
          : `Payment rejected for Order ${modalState.order.order_number}.`
      );
      setOrders((prev) => prev.filter((o) => o.id !== modalState.order.id));
      setModalState(null);
      router.refresh();
    } catch {
      const msg = "Network error while updating verification status.";
      setActionError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (orders.length === 0) {
    return (
      <EmptyState
        icon={BadgeCheck}
        title="No pending UPI verifications"
        description="All submitted manual UPI orders have been reviewed. New submissions will appear here automatically."
        actionLabel="View All Orders"
        actionHref="/admin/orders"
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-md border border-amber-200 bg-amber-50 p-4 flex items-start gap-3 text-xs text-amber-950">
        <ShieldAlert className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong>Manual Bank Reconciliation Required:</strong> Confirm the
          UTR/Transaction Reference and payable amount directly in your bank or
          merchant UPI settlement app before marking any order as Verified.
        </p>
      </div>

      <div className="space-y-6">
        {orders.map((order) => {
          const proofPath = order.payment_submission?.screenshot_path;
          const utr = order.payment_submission?.utr_reference;
          const signedUrl = signedUrls[order.id];

          return (
            <article
              key={order.id}
              className="rounded-md border border-hairline bg-surface p-6 grid gap-6 lg:grid-cols-12"
            >
              {/* Left: Order & Customer Details */}
              <div className="lg:col-span-7 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
                  <div>
                    <Link
                      href={`/admin/orders/${order.id}`}
                      className="font-mono text-base font-semibold text-accent hover:underline"
                    >
                      {order.order_number}
                    </Link>
                    <p className="text-xs text-ink-muted">
                      Submitted {formatDateTime(order.created_at)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] uppercase tracking-wider text-ink-muted">
                      Payable Total
                    </p>
                    <p className="text-xl font-semibold text-ink tabular-nums">
                      {formatINR(Number(order.total_amount))}
                    </p>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-1">
                    <p className="uppercase tracking-wider text-ink-muted text-[10px]">
                      Customer Details
                    </p>
                    <p className="font-semibold text-ink text-sm">
                      {order.customer_name}
                    </p>
                    <p className="text-ink-secondary">{order.customer_phone}</p>
                    {order.customer_email && (
                      <p className="text-ink-secondary">{order.customer_email}</p>
                    )}
                  </div>

                  {utr && (
                    <div className="space-y-1">
                      <p className="uppercase tracking-wider text-ink-muted text-[10px]">
                        Submitted UTR / Reference
                      </p>
                      <p className="font-mono text-sm font-semibold text-ink bg-canvas border border-hairline rounded-sm px-2.5 py-1.5 inline-block">
                        {utr}
                      </p>
                    </div>
                  )}
                </div>

                <div className="text-xs text-ink-secondary">
                  <p className="uppercase tracking-wider text-ink-muted text-[10px] mb-1">
                    Ordered Items ({order.items?.length ?? 0})
                  </p>
                  <ul className="space-y-1">
                    {(order.items ?? []).map((item) => (
                      <li key={item.id} className="flex justify-between">
                        <span>
                          {item.product_name_snapshot} &times; {item.quantity}
                        </span>
                        <span className="tabular-nums font-medium text-ink">
                          {formatINR(Number(item.line_total))}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-2 flex flex-wrap gap-3">
                  <Button
                    onClick={() => openModal("verify", order)}
                    className="flex-1 sm:flex-none"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Verify &amp; Confirm Order
                  </Button>
                  <Button
                    variant="danger"
                    onClick={() => openModal("reject", order)}
                    className="flex-1 sm:flex-none"
                  >
                    <XCircle className="h-4 w-4" />
                    Reject Payment
                  </Button>
                </div>
              </div>

              {/* Right: Private Payment Screenshot via Signed URL */}
              <div className="lg:col-span-5 rounded-md border border-hairline bg-canvas p-4 flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-ink">
                    Payment Screenshot (Private)
                  </span>
                  {proofPath && (
                    <button
                      type="button"
                      onClick={() => fetchSignedProof(order.id, proofPath)}
                      disabled={loadingProof[order.id]}
                      className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline cursor-pointer"
                    >
                      <RefreshCw
                        className={`h-3 w-3 ${
                          loadingProof[order.id] ? "animate-spin" : ""
                        }`}
                      />
                      {signedUrl ? "Refresh URL (60s)" : "Load Screenshot"}
                    </button>
                  )}
                </div>

                <div className="flex-1 min-h-56 rounded-sm border border-hairline bg-surface flex items-center justify-center overflow-hidden p-2">
                  {!proofPath ? (
                    <p className="text-xs text-ink-muted">
                      No screenshot attached
                    </p>
                  ) : signedUrl ? (
                    <a
                      href={signedUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="block w-full h-full"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={signedUrl}
                        alt={`Payment proof for ${order.order_number}`}
                        className="max-h-72 w-full object-contain mx-auto"
                      />
                    </a>
                  ) : (
                    <div className="text-center space-y-2 p-4">
                      <Button
                        size="sm"
                        variant="outline"
                        loading={loadingProof[order.id]}
                        onClick={() => fetchSignedProof(order.id, proofPath)}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Reveal Secure Screenshot
                      </Button>
                      <p className="text-[11px] text-ink-muted">
                        Generates a short-lived 60-second signed URL.
                      </p>
                    </div>
                  )}
                </div>

                {proofErrors[order.id] && (
                  <p className="text-xs text-red-700">
                    {proofErrors[order.id]}
                  </p>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Confirmation Modal */}
      <Modal
        open={Boolean(modalState)}
        onClose={() => !submitting && setModalState(null)}
        title={
          modalState?.mode === "verify"
            ? `Confirm UPI Payment Verification`
            : `Reject UPI Payment`
        }
        description={
          modalState
            ? `Order ${modalState.order.order_number} · ${formatINR(
                Number(modalState.order.total_amount)
              )}${
                modalState.order.payment_submission?.utr_reference
                  ? ` · UTR: ${modalState.order.payment_submission.utr_reference}`
                  : ""
              }`
            : undefined
        }
      >
        {modalState && (
          <div className="space-y-4">
            {modalState.mode === "verify" ? (
              <p className="text-xs text-ink-secondary leading-relaxed">
                Confirm that you have checked your bank/UPI settlement and
                received{" "}
                <strong className="text-ink">
                  {formatINR(Number(modalState.order.total_amount))}
                </strong>
                . This will mark payment as <strong>Verified</strong> and move
                the order to <strong>Confirmed</strong> for fulfilment.
              </p>
            ) : (
              <p className="text-xs text-ink-secondary leading-relaxed">
                Rejecting this payment will keep the order unconfirmed, restore
                reserved product stock, and display your rejection reason to the
                customer.
              </p>
            )}

            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                {modalState.mode === "verify"
                  ? "Verification Note (Optional)"
                  : "Rejection Reason (Mandatory — Visible to Customer) *"}
              </label>
              <textarea
                rows={3}
                value={noteOrReason}
                onChange={(e) => setNoteOrReason(e.target.value)}
                placeholder={
                  modalState.mode === "verify"
                    ? "e.g. Matched in merchant UPI settlement"
                    : "e.g. Payment screenshot unclear / Amount mismatch"
                }
                className="w-full rounded-md border border-hairline bg-canvas p-3 text-sm focus:border-accent focus:outline-none"
              />
            </div>

            {actionError && (
              <p className="text-xs text-red-700">{actionError}</p>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <Button
                variant="outline"
                onClick={() => setModalState(null)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button
                variant={modalState.mode === "verify" ? "primary" : "danger"}
                loading={submitting}
                onClick={handleConfirmAction}
              >
                {modalState.mode === "verify"
                  ? "Confirm Verification"
                  : "Confirm Rejection"}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

