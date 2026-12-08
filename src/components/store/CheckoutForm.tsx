"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  CheckCircle2,
  Lock,
  ShoppingBag,
  Tag,
  Upload,
  X,
} from "lucide-react";
import type { Address, Profile, StoreSettings } from "@/types/database";
import { useCart } from "./CartProvider";
import { UpiQrDisplay } from "./UpiQrDisplay";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toaster";
import { formatINR } from "@/lib/format";
import { calculateOrderTotals } from "@/lib/orders/state-machine";
import { checkoutSchema, type CheckoutInput } from "@/lib/validations/schemas";

interface CheckoutFormProps {
  settings: StoreSettings;
  profile: Profile | null;
  userEmail: string | null;
  savedAddresses: Address[];
}

export function CheckoutForm({
  settings,
  profile,
  userEmail,
  savedAddresses,
}: CheckoutFormProps) {
  const router = useRouter();
  const { items, hydrated, clearCart } = useCart();
  const { toast } = useToast();

  const defaultAddr =
    savedAddresses.find((a) => a.is_default) ?? savedAddresses[0] ?? null;

  const [idempotencyKey] = React.useState(() =>
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`
  );

  const [uploadingProof, setUploadingProof] = React.useState(false);
  const [proofError, setProofError] = React.useState<string | null>(null);
  const [proofPreviewName, setProofPreviewName] = React.useState<string | null>(
    null
  );
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [couponInput, setCouponInput] = React.useState("");
  const [couponBusy, setCouponBusy] = React.useState(false);
  const [couponError, setCouponError] = React.useState<string | null>(null);
  const [appliedCoupon, setAppliedCoupon] = React.useState<{
    code: string;
    discountPercent: number;
    productId: string | null;
    targetProductName: string | null;
    message: string;
  } | null>(null);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutInput>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      idempotencyKey,
      customerName: defaultAddr?.recipient_name || profile?.full_name || "",
      customerPhone: defaultAddr?.phone || profile?.phone || "",
      customerEmail: userEmail || profile?.email || "",
      addressLine1: defaultAddr?.address_line1 || "",
      addressLine2: defaultAddr?.address_line2 || "",
      city: defaultAddr?.city || "",
      state: defaultAddr?.state || "",
      postalCode: defaultAddr?.postal_code || "",
      orderNotes: "",
      paymentMethod: "upi",
      utrReference: "",
      screenshotPath: "",
      couponCode: "",
      items: [],
    },
  });

  // Keep form items synchronized with cart
  React.useEffect(() => {
    setValue(
      "items",
      items.map((i) => ({ productId: i.productId, quantity: i.quantity }))
    );
  }, [items, setValue]);

  const selectedPaymentMethod = useWatch({ control, name: "paymentMethod" });
  const screenshotPath = useWatch({ control, name: "screenshotPath" });

  const applySavedAddress = (addr: Address) => {
    setValue("customerName", addr.recipient_name, { shouldValidate: true });
    setValue("customerPhone", addr.phone, { shouldValidate: true });
    setValue("addressLine1", addr.address_line1, { shouldValidate: true });
    setValue("addressLine2", addr.address_line2 || "");
    setValue("city", addr.city, { shouldValidate: true });
    setValue("state", addr.state, { shouldValidate: true });
    setValue("postalCode", addr.postal_code, { shouldValidate: true });
  };

  const handleProofUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setProofError(null);
    const allowed = settings.allowed_proof_formats ?? [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];
    if (!allowed.includes(file.type)) {
      setProofError(
        `Please upload a valid image (${allowed
          .map((m) => m.replace("image/", "").toUpperCase())
          .join(", ")}).`
      );
      return;
    }

    const maxBytes = (settings.max_proof_size_mb || 5) * 1024 * 1024;
    if (file.size > maxBytes) {
      setProofError(
        `Screenshot exceeds the ${settings.max_proof_size_mb || 5} MB size limit.`
      );
      return;
    }

    setUploadingProof(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/checkout/upload-proof", {
        method: "POST",
        body: formData,
      });
      const json = await res.json();

      if (!res.ok) {
        const msg = json.error ?? "Failed to upload payment screenshot.";
        setProofError(msg);
        toast.error(msg, { title: "Screenshot upload failed" });
        return;
      }

      setValue("screenshotPath", json.path, { shouldValidate: true });
      setProofPreviewName(file.name);
      toast.success("Payment screenshot uploaded.");
    } catch {
      const msg = "Network error while uploading screenshot.";
      setProofError(msg);
      toast.error(msg);
    } finally {
      setUploadingProof(false);
    }
  };

  const applyCoupon = async (rawCode?: string) => {
    const code = (rawCode ?? couponInput).trim().toUpperCase();
    if (!code) {
      setCouponError("Enter a coupon code.");
      return;
    }
    setCouponError(null);
    setCouponBusy(true);
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        const msg = json.error ?? "Unable to apply coupon.";
        setCouponError(msg);
        toast.error(msg, { title: "Coupon not applied" });
        return;
      }
      setAppliedCoupon({
        code: json.code,
        discountPercent: json.discountPercent,
        productId: json.productId ?? null,
        targetProductName: json.targetProductName ?? null,
        message: json.message,
      });
      setCouponInput(json.code);
      setValue("couponCode", json.code);
      toast.success(json.message ?? `Coupon ${json.code} applied!`);

      // Celebratory confetti burst in PVN Mart's palette (respects reduced motion)
      void import("canvas-confetti").then(({ default: confetti }) => {
        confetti({
          particleCount: 70,
          spread: 68,
          origin: { y: 0.68 },
          colors: ["#123D2B", "#09291D", "#D4AF37", "#4E8B63", "#F8F6F0"],
          disableForReducedMotion: true,
        });
      });
    } catch {
      const msg = "Network error while checking coupon.";
      setCouponError(msg);
      toast.error(msg);
    } finally {
      setCouponBusy(false);
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponError(null);
    setCouponInput("");
    setValue("couponCode", "");
  };

  const onSubmit = async (values: CheckoutInput) => {
    setSubmitError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const json = await res.json();

      if (!res.ok) {
        const msg =
          json.error ?? "Could not place order. Please review your details.";
        setSubmitError(msg);
        toast.error(msg, { title: "Order not placed" });
        return;
      }

      toast.success(`Order ${json.orderNumber} placed successfully!`);
      clearCart();
      router.push(`/orders/${json.orderId}?submitted=1`);
      router.refresh();
    } catch {
      const msg = "Network error while submitting order.";
      setSubmitError(msg);
      toast.error(msg);
    }
  };

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12">
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-16">
        <EmptyState
          icon={ShoppingBag}
          title="Your cart is empty"
          description="Add products to your cart before proceeding to checkout."
          actionLabel="Browse Products"
          actionHref="/products"
        />
      </div>
    );
  }

  const totals = calculateOrderTotals(
    items.map((i) => ({
      productId: i.productId,
      price: i.price,
      salePrice: i.salePrice,
      quantity: i.quantity,
    })),
    settings,
    appliedCoupon
      ? {
          discountPercent: appliedCoupon.discountPercent,
          productId: appliedCoupon.productId,
        }
      : null
  );

  return (
    <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 overflow-x-clip">
      <div className="border-b border-hairline pb-5 sm:pb-6">
        <p className="text-xs uppercase tracking-[0.18em] text-ink-muted">
          Checkout
        </p>
        <h1 className="mt-1.5 font-editorial text-3xl sm:text-4xl text-ink">
          Delivery &amp; Payment
        </h1>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="mt-8 sm:mt-10 grid gap-8 lg:gap-10 lg:grid-cols-12"
      >
        {/* Left: Delivery & Payment Details */}
        <div className="lg:col-span-7 min-w-0 space-y-8 sm:space-y-10">
          {/* Saved Address Selector */}
          {savedAddresses.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-ink">
                  Saved Addresses
                </h2>
                <Link
                  href="/account"
                  className="text-xs text-accent hover:underline"
                >
                  Manage addresses
                </Link>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                {savedAddresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => applySavedAddress(addr)}
                    className="text-left rounded-md border border-hairline bg-surface p-3.5 hover:border-accent transition-colors cursor-pointer"
                  >
                    <p className="text-xs font-semibold text-ink">
                      {addr.label}{" "}
                      {addr.is_default && (
                        <span className="ml-1 text-[10px] text-accent">
                          (Default)
                        </span>
                      )}
                    </p>
                    <p className="mt-1 text-xs text-ink-secondary">
                      {addr.recipient_name} &middot; {addr.phone}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-muted line-clamp-2">
                      {addr.address_line1}, {addr.city}, {addr.state}{" "}
                      {addr.postal_code}
                    </p>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Customer & Shipping Form */}
          <section className="space-y-5 rounded-md border border-hairline bg-surface p-4 sm:p-6 min-w-0">
            <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-ink">
              1. Customer &amp; Delivery Address
            </h2>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-ink mb-1.5">
                  Full Name *
                </label>
                <input
                  {...register("customerName")}
                  className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm focus:border-accent focus:outline-none"
                  placeholder="Recipient full name"
                />
                {errors.customerName && (
                  <p className="mt-1 text-xs text-red-700">
                    {errors.customerName.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-ink mb-1.5">
                  Phone Number *
                </label>
                <input
                  {...register("customerPhone")}
                  className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm focus:border-accent focus:outline-none"
                  placeholder="+91 98XXXXXXXX"
                />
                {errors.customerPhone && (
                  <p className="mt-1 text-xs text-red-700">
                    {errors.customerPhone.message}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                Email Address (for order updates)
              </label>
              <input
                type="email"
                {...register("customerEmail")}
                className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm focus:border-accent focus:outline-none"
                placeholder="you@example.com"
              />
              {errors.customerEmail && (
                <p className="mt-1 text-xs text-red-700">
                  {errors.customerEmail.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                Delivery Address Line 1 *
              </label>
              <input
                {...register("addressLine1")}
                className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm focus:border-accent focus:outline-none"
                placeholder="House / Flat No., Building, Street"
              />
              {errors.addressLine1 && (
                <p className="mt-1 text-xs text-red-700">
                  {errors.addressLine1.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                Address Line 2 (Optional)
              </label>
              <input
                {...register("addressLine2")}
                className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm focus:border-accent focus:outline-none"
                placeholder="Landmark, Area"
              />
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-ink mb-1.5">
                  City *
                </label>
                <input
                  {...register("city")}
                  placeholder="Turakapeta / L.N. Peta"
                  className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm focus:border-accent focus:outline-none"
                />
                {errors.city && (
                  <p className="mt-1 text-xs text-red-700">
                    {errors.city.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-ink mb-1.5">
                  State *
                </label>
                <input
                  {...register("state")}
                  placeholder="Andhra Pradesh"
                  className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm focus:border-accent focus:outline-none"
                />
                {errors.state && (
                  <p className="mt-1 text-xs text-red-700">
                    {errors.state.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-ink mb-1.5">
                  Postal Code *
                </label>
                <input
                  {...register("postalCode")}
                  className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm focus:border-accent focus:outline-none"
                  placeholder="532458"
                />
                {errors.postalCode && (
                  <p className="mt-1 text-xs text-red-700">
                    {errors.postalCode.message}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                Order Notes (Optional)
              </label>
              <textarea
                rows={2}
                {...register("orderNotes")}
                className="w-full rounded-md border border-hairline bg-canvas p-3 text-sm focus:border-accent focus:outline-none"
                placeholder="Delivery instructions or gift note..."
              />
            </div>
          </section>

          {/* Payment Method Selection */}
          <section className="space-y-5 rounded-md border border-hairline bg-surface p-4 sm:p-6 min-w-0">
            <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-ink">
              2. Payment Method
            </h2>

            <div className="grid sm:grid-cols-2 gap-3">
              <label
                className={`flex items-start gap-3 rounded-md border p-4 cursor-pointer transition-colors ${
                  selectedPaymentMethod === "upi"
                    ? "border-accent bg-accent-soft/40"
                    : "border-hairline bg-canvas hover:border-ink/30"
                }`}
              >
                <input
                  type="radio"
                  value="upi"
                  {...register("paymentMethod")}
                  className="mt-1 accent-accent"
                />
                <div>
                  <p className="text-sm font-semibold text-ink">
                    Manual UPI Transfer
                  </p>
                  <p className="mt-0.5 text-xs text-ink-secondary">
                    GPay, PhonePe, Paytm or any UPI app. Verified by our team.
                  </p>
                </div>
              </label>

              {settings.cod_enabled && (
                <label
                  className={`flex items-start gap-3 rounded-md border p-4 cursor-pointer transition-colors ${
                    selectedPaymentMethod === "cod"
                      ? "border-accent bg-accent-soft/40"
                      : "border-hairline bg-canvas hover:border-ink/30"
                  }`}
                >
                  <input
                    type="radio"
                    value="cod"
                    {...register("paymentMethod")}
                    className="mt-1 accent-accent"
                  />
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      Cash on Delivery
                    </p>
                    <p className="mt-0.5 text-xs text-ink-secondary">
                      Pay in cash or UPI upon delivery at your doorstep.
                    </p>
                  </div>
                </label>
              )}
            </div>

            {selectedPaymentMethod === "upi" && (
              <div className="space-y-5 pt-2">
                <UpiQrDisplay
                  upiId={settings.upi_id}
                  payeeName={settings.upi_payee_name}
                  upiQrUrl={settings.upi_qr_url}
                  payableAmount={totals.total}
                />

                {/* Payment Screenshot Upload */}
                <div>
                  <label className="block text-xs font-medium text-ink mb-1.5">
                    Upload Payment Screenshot *
                  </label>
                  <p className="text-[11px] text-ink-muted mb-2">
                    Accepted formats:{" "}
                    {(settings.allowed_proof_formats ?? ["image/jpeg", "image/png", "image/webp"])
                      .map((f) => f.replace("image/", "").toUpperCase())
                      .join(", ")}{" "}
                    &middot; Max {settings.max_proof_size_mb || 5} MB. Stored
                    privately for verification only.
                  </p>

                  <label className="flex items-center justify-between gap-3 rounded-md border border-dashed border-hairline bg-canvas px-4 py-3 cursor-pointer hover:border-accent transition-colors min-w-0 overflow-hidden">
                    <span className="flex items-center gap-2 text-xs text-ink-secondary min-w-0">
                      <Upload className="h-4 w-4 text-accent shrink-0" />
                      <span className="truncate">
                        {uploadingProof
                          ? "Uploading screenshot..."
                          : proofPreviewName
                          ? `Uploaded: ${proofPreviewName}`
                          : "Choose payment screenshot"}
                      </span>
                    </span>
                    <span className="text-xs font-medium text-accent shrink-0">
                      Browse
                    </span>
                    <input
                      type="file"
                      accept={(
                        settings.allowed_proof_formats ?? [
                          "image/jpeg",
                          "image/png",
                          "image/webp",
                        ]
                      ).join(",")}
                      onChange={handleProofUpload}
                      disabled={uploadingProof}
                      className="sr-only"
                    />
                  </label>

                  {screenshotPath && !proofError && (
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs text-emerald-800">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Screenshot securely attached to this order.
                    </p>
                  )}
                  {proofError && (
                    <p className="mt-1 text-xs text-red-700">{proofError}</p>
                  )}
                  {errors.screenshotPath && !proofError && (
                    <p className="mt-1 text-xs text-red-700">
                      {errors.screenshotPath.message}
                    </p>
                  )}
                </div>

                <div className="rounded-sm border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                  Note: Submitting this order sends your payment proof for{" "}
                  <strong>manual admin verification</strong>. Your order will be
                  marked <em>Pending Payment Verification</em> until confirmed.
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Right: Order Review & Submit */}
        <aside className="lg:col-span-5 min-w-0">
          <div className="rounded-md border border-hairline bg-surface p-4 sm:p-6 space-y-5 lg:sticky lg:top-36 min-w-0">
            <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-ink">
              Order Review
            </h2>

            <div className="divide-y divide-hairline max-h-80 overflow-y-auto pr-1">
              {items.map((item) => {
                const unitPrice = item.salePrice ?? item.price;
                return (
                  <div
                    key={item.productId}
                    className="py-3 flex items-center justify-between gap-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-ink truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-ink-muted tabular-nums">
                        Qty {item.quantity} &times; {formatINR(unitPrice)}
                      </p>
                    </div>
                    <p className="font-medium text-ink tabular-nums shrink-0">
                      {formatINR(unitPrice * item.quantity)}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Apply Coupon Box */}
            <div className="border-t border-hairline pt-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="checkout-coupon-input"
                  className="text-xs font-medium text-ink flex items-center gap-1.5"
                >
                  <Tag className="h-3.5 w-3.5 text-accent" />
                  Coupon Code
                </label>
                {!appliedCoupon &&
                  settings.offer_banner_enabled &&
                  settings.offer_banner_code?.trim() && (
                    <button
                      type="button"
                      onClick={() => applyCoupon(settings.offer_banner_code)}
                      className="text-[11px] font-medium text-accent hover:underline cursor-pointer"
                    >
                      Try {settings.offer_banner_code.trim().toUpperCase()}
                    </button>
                  )}
              </div>

              {appliedCoupon ? (
                <div className="flex items-center justify-between gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                  <div className="min-w-0">
                    <p className="font-semibold font-mono">{appliedCoupon.code}</p>
                    <p className="text-[11px] truncate">{appliedCoupon.message}</p>
                  </div>
                  <button
                    type="button"
                    onClick={removeCoupon}
                    className="p-1 text-emerald-800 hover:text-red-700 cursor-pointer shrink-0"
                    aria-label="Remove coupon"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    id="checkout-coupon-input"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Enter coupon code"
                    className="h-10 flex-1 min-w-0 rounded-md border border-hairline bg-canvas px-3 text-xs font-mono uppercase focus:border-accent focus:outline-none"
                  />
                  <Button
                    type="button"
                    size="md"
                    variant="outline"
                    loading={couponBusy}
                    onClick={() => applyCoupon()}
                    className="shrink-0"
                  >
                    Apply
                  </Button>
                </div>
              )}

              {couponError && (
                <p className="text-xs text-red-700">{couponError}</p>
              )}
            </div>

            <div className="space-y-2.5 border-t border-hairline pt-4 text-sm">
              <div className="flex justify-between text-ink-secondary">
                <span>Subtotal</span>
                <span className="tabular-nums text-ink">
                  {formatINR(totals.subtotal)}
                </span>
              </div>
              {totals.discount > 0 && (
                <div className="flex justify-between text-emerald-800 font-medium">
                  <span>
                    Coupon ({appliedCoupon?.code} · {appliedCoupon?.discountPercent}%)
                  </span>
                  <span className="tabular-nums">
                    -{formatINR(totals.discount)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-ink-secondary">
                <span>Shipping</span>
                <span className="tabular-nums text-ink">
                  {formatINR(totals.shipping)}
                </span>
              </div>
              <div className="flex justify-between items-baseline border-t border-hairline pt-3">
                <span className="font-semibold text-ink">Total Payable</span>
                <span className="text-xl font-semibold text-ink tabular-nums">
                  {formatINR(totals.total)}
                </span>
              </div>
            </div>

            {submitError && (
              <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{submitError}</span>
              </div>
            )}

            <Button
              type="submit"
              size="lg"
              loading={isSubmitting}
              disabled={uploadingProof}
              className="w-full"
            >
              <Lock className="h-4 w-4" />
              {selectedPaymentMethod === "upi"
                ? "Submit Order for Verification"
                : "Place Cash on Delivery Order"}
            </Button>

            <p className="text-[11px] text-ink-muted text-center">
              Totals and product availability are verified securely on the
              server.
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}
