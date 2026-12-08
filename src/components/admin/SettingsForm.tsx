"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Upload } from "lucide-react";
import type { StoreSettings } from "@/types/database";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toaster";

const PROOF_FORMAT_OPTIONS = [
  { mime: "image/jpeg", label: "JPEG (.jpg)" },
  { mime: "image/png", label: "PNG (.png)" },
  { mime: "image/webp", label: "WebP (.webp)" },
];

export function SettingsForm({ initial }: { initial: StoreSettings }) {
  const router = useRouter();
  const { toast } = useToast();
  const [form, setForm] = React.useState({
    storeName: initial.store_name,
    storeTagline: initial.store_tagline,
    logoUrl: initial.logo_url ?? "",
    heroTitle: initial.hero_title,
    heroSubtitle: initial.hero_subtitle,
    heroCtaText: initial.hero_cta_text,
    heroCtaHref: initial.hero_cta_href,
    heroImageUrl: initial.hero_image_url ?? "",
    promoTitle: initial.promo_title,
    promoDescription: initial.promo_description,
    promoCtaText: initial.promo_cta_text,
    promoCtaHref: initial.promo_cta_href,
    contactEmail: initial.contact_email,
    contactPhone: initial.contact_phone,
    supportHours: initial.support_hours,
    storeAddress: initial.store_address,
    upiId: initial.upi_id,
    upiPayeeName: initial.upi_payee_name,
    upiQrUrl: initial.upi_qr_url ?? "",
    shippingCharge: String(initial.shipping_charge),
    freeShippingThreshold: String(initial.free_shipping_threshold),
    codEnabled: initial.cod_enabled,
    codDefaultOrderStatus: initial.cod_default_order_status,
    allowedProofFormats: initial.allowed_proof_formats ?? [
      "image/jpeg",
      "image/png",
      "image/webp",
    ],
    maxProofSizeMb: String(initial.max_proof_size_mb ?? 5),
    newsletterEnabled: initial.newsletter_enabled,
    offerBannerEnabled: initial.offer_banner_enabled ?? true,
    offerBannerBadge: initial.offer_banner_badge ?? "New User Offer",
    offerBannerTitle:
      initial.offer_banner_title ??
      "First Order Special: Get 10% Off Daily Essentials",
    offerBannerSubtitle:
      initial.offer_banner_subtitle ??
      "Kotha customers ki welcome gift! Apply code WELCOME10 at checkout — valid on your first order.",
    offerBannerCode: initial.offer_banner_code ?? "WELCOME10",
    offerBannerCtaText:
      initial.offer_banner_cta_text ?? "Shop & Apply Offer",
    offerBannerCtaHref: initial.offer_banner_cta_href ?? "/products",
    policiesShipping: initial.policies_shipping,
    policiesReturns: initial.policies_returns,
    policiesPrivacy: initial.policies_privacy,
    policiesTerms: initial.policies_terms,
  });

  const [uploadingField, setUploadingField] = React.useState<string | null>(
    null
  );
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [saved, setSaved] = React.useState(false);

  const uploadMedia = async (
    file: File,
    field: "logoUrl" | "heroImageUrl" | "upiQrUrl",
    folder: string
  ) => {
    setUploadingField(field);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", folder);
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        const msg = json.error ?? "Upload failed.";
        setError(msg);
        toast.error(msg);
        return;
      }
      setForm((prev) => ({ ...prev, [field]: json.url }));
      toast.success("Image uploaded successfully.");
    } finally {
      setUploadingField(null);
    }
  };

  const toggleProofFormat = (mime: string) => {
    setForm((prev) => {
      const exists = prev.allowedProofFormats.includes(mime);
      const next = exists
        ? prev.allowedProofFormats.filter((m) => m !== mime)
        : [...prev.allowedProofFormats, mime];
      return { ...prev, allowedProofFormats: next };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaved(false);
    setSaving(true);

    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          logoUrl: form.logoUrl || null,
          heroImageUrl: form.heroImageUrl || null,
          upiQrUrl: form.upiQrUrl || null,
          shippingCharge: Number(form.shippingCharge),
          freeShippingThreshold: Number(form.freeShippingThreshold),
          maxProofSizeMb: Number(form.maxProofSizeMb),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        const msg = json.error ?? "Failed to update business settings.";
        setError(msg);
        toast.error(msg, { title: "Save failed" });
        return;
      }
      setSaved(true);
      toast.success("Business settings saved successfully.");
      router.refresh();
    } catch {
      const msg = "Network error while saving settings.";
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8 max-w-4xl">
      {/* Brand & Storefront Identity */}
      <section className="rounded-md border border-hairline bg-surface p-6 space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-ink">
          Brand Identity &amp; Contact
        </h2>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-ink mb-1">
              Store Name *
            </label>
            <input
              required
              value={form.storeName}
              onChange={(e) => setForm({ ...form, storeName: e.target.value })}
              className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink mb-1">
              Store Logo URL
            </label>
            <div className="flex gap-2">
              <input
                value={form.logoUrl}
                onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
                placeholder="Optional logo URL"
                className="h-10 flex-1 rounded-md border border-hairline bg-canvas px-3 text-xs"
              />
              <label className="inline-flex items-center gap-1.5 h-10 px-3 rounded-md border border-hairline bg-canvas text-xs font-medium cursor-pointer hover:bg-subtle">
                <Upload className="h-3.5 w-3.5 text-accent" />
                {uploadingField === "logoUrl" ? "..." : "Upload"}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) =>
                    e.target.files?.[0] &&
                    uploadMedia(e.target.files[0], "logoUrl", "branding")
                  }
                  className="sr-only"
                />
              </label>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-ink mb-1">
            Store Tagline
          </label>
          <input
            value={form.storeTagline}
            onChange={(e) => setForm({ ...form, storeTagline: e.target.value })}
            className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm"
          />
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-ink mb-1">
              Contact Email *
            </label>
            <input
              type="email"
              required
              value={form.contactEmail}
              onChange={(e) =>
                setForm({ ...form, contactEmail: e.target.value })
              }
              className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink mb-1">
              Contact Phone *
            </label>
            <input
              required
              value={form.contactPhone}
              onChange={(e) =>
                setForm({ ...form, contactPhone: e.target.value })
              }
              className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink mb-1">
              Support Hours
            </label>
            <input
              value={form.supportHours}
              onChange={(e) =>
                setForm({ ...form, supportHours: e.target.value })
              }
              className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-ink mb-1">
            Business / Store Address *
          </label>
          <input
            required
            value={form.storeAddress}
            onChange={(e) => setForm({ ...form, storeAddress: e.target.value })}
            className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm"
          />
        </div>
      </section>

      {/* Manual UPI & Checkout Settings */}
      <section className="rounded-md border border-hairline bg-surface p-6 space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-ink">
          UPI Payment, Shipping &amp; COD (INR)
        </h2>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-ink mb-1">
              Merchant UPI ID *
            </label>
            <input
              required
              value={form.upiId}
              onChange={(e) => setForm({ ...form, upiId: e.target.value })}
              className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink mb-1">
              UPI Payee Name *
            </label>
            <input
              required
              value={form.upiPayeeName}
              onChange={(e) =>
                setForm({ ...form, upiPayeeName: e.target.value })
              }
              className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-ink mb-1">
            Custom Merchant UPI QR Image (Optional — auto-generated if empty)
          </label>
          <div className="flex gap-2">
            <input
              value={form.upiQrUrl}
              onChange={(e) => setForm({ ...form, upiQrUrl: e.target.value })}
              placeholder="Upload or paste merchant QR image URL"
              className="h-10 flex-1 rounded-md border border-hairline bg-canvas px-3 text-xs"
            />
            <label className="inline-flex items-center gap-1.5 h-10 px-3 rounded-md border border-hairline bg-canvas text-xs font-medium cursor-pointer hover:bg-subtle">
              <Upload className="h-3.5 w-3.5 text-accent" />
              {uploadingField === "upiQrUrl" ? "..." : "Upload QR"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) =>
                  e.target.files?.[0] &&
                  uploadMedia(e.target.files[0], "upiQrUrl", "upi")
                }
                className="sr-only"
              />
            </label>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-ink mb-1">
              Standard Shipping (₹)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              required
              value={form.shippingCharge}
              onChange={(e) =>
                setForm({ ...form, shippingCharge: e.target.value })
              }
              className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink mb-1">
              Free Shipping Above (₹)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              required
              value={form.freeShippingThreshold}
              onChange={(e) =>
                setForm({ ...form, freeShippingThreshold: e.target.value })
              }
              className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink mb-1">
              Max UPI Screenshot Size (MB)
            </label>
            <input
              type="number"
              min="1"
              max="20"
              required
              value={form.maxProofSizeMb}
              onChange={(e) =>
                setForm({ ...form, maxProofSizeMb: e.target.value })
              }
              className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm tabular-nums"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 pt-1">
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-xs font-medium text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={form.codEnabled}
                onChange={(e) =>
                  setForm({ ...form, codEnabled: e.target.checked })
                }
                className="accent-accent"
              />
              Enable Cash on Delivery (COD)
            </label>
            <div>
              <label className="block text-[11px] text-ink-secondary mb-1">
                Default COD Order Status
              </label>
              <select
                value={form.codDefaultOrderStatus}
                onChange={(e) =>
                  setForm({
                    ...form,
                    codDefaultOrderStatus: e.target.value as
                      | "confirmed"
                      | "pending_processing",
                  })
                }
                className="h-9 w-full rounded-md border border-hairline bg-canvas px-2.5 text-xs"
              >
                <option value="confirmed">Confirmed</option>
                <option value="pending_processing">Pending Processing</option>
              </select>
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-ink mb-1.5">
              Accepted UPI Screenshot Formats
            </p>
            <div className="flex flex-wrap gap-3">
              {PROOF_FORMAT_OPTIONS.map((opt) => (
                <label
                  key={opt.mime}
                  className="inline-flex items-center gap-1.5 text-xs text-ink-secondary cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={form.allowedProofFormats.includes(opt.mime)}
                    onChange={() => toggleProofFormat(opt.mime)}
                    className="accent-accent"
                  />
                  {opt.label}
                </label>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Homepage Hero & Promo */}
      <section className="rounded-md border border-hairline bg-surface p-6 space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-ink">
          Homepage Hero &amp; Promotional Banner
        </h2>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-ink mb-1">
              Hero Headline *
            </label>
            <input
              required
              value={form.heroTitle}
              onChange={(e) => setForm({ ...form, heroTitle: e.target.value })}
              className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink mb-1">
              Hero Image URL
            </label>
            <div className="flex gap-2">
              <input
                value={form.heroImageUrl}
                onChange={(e) =>
                  setForm({ ...form, heroImageUrl: e.target.value })
                }
                className="h-10 flex-1 rounded-md border border-hairline bg-canvas px-3 text-xs"
              />
              <label className="inline-flex items-center gap-1.5 h-10 px-3 rounded-md border border-hairline bg-canvas text-xs font-medium cursor-pointer hover:bg-subtle">
                <Upload className="h-3.5 w-3.5 text-accent" />
                {uploadingField === "heroImageUrl" ? "..." : "Upload"}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) =>
                    e.target.files?.[0] &&
                    uploadMedia(e.target.files[0], "heroImageUrl", "hero")
                  }
                  className="sr-only"
                />
              </label>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-ink mb-1">
            Hero Subtitle
          </label>
          <input
            value={form.heroSubtitle}
            onChange={(e) => setForm({ ...form, heroSubtitle: e.target.value })}
            className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-ink mb-1">
              Promo Headline
            </label>
            <input
              value={form.promoTitle}
              onChange={(e) => setForm({ ...form, promoTitle: e.target.value })}
              className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink mb-1">
              Promo Description
            </label>
            <input
              value={form.promoDescription}
              onChange={(e) =>
                setForm({ ...form, promoDescription: e.target.value })
              }
              className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm"
            />
          </div>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-ink cursor-pointer">
          <input
            type="checkbox"
            checked={form.newsletterEnabled}
            onChange={(e) =>
              setForm({ ...form, newsletterEnabled: e.target.checked })
            }
            className="accent-accent"
          />
          Show newsletter subscription bar in storefront footer
        </label>
      </section>

      {/* Offers & New-User Discount Banner */}
      <section className="rounded-md border border-hairline bg-surface p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-ink">
              Offers &amp; New-User Discount Banner
            </h2>
            <p className="mt-1 text-xs text-ink-secondary">
              Displayed below categories on the homepage and at the top of
              Catalog &amp; Cart with a 1-click coupon copy chip.
            </p>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-ink cursor-pointer">
            <input
              type="checkbox"
              checked={form.offerBannerEnabled}
              onChange={(e) =>
                setForm({ ...form, offerBannerEnabled: e.target.checked })
              }
              className="accent-accent"
            />
            Show Offers Banner on Storefront
          </label>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-ink mb-1">
              Badge Label
            </label>
            <input
              value={form.offerBannerBadge}
              onChange={(e) =>
                setForm({ ...form, offerBannerBadge: e.target.value })
              }
              placeholder="New User Offer"
              className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink mb-1">
              Featured Coupon Code (Optional)
            </label>
            <input
              value={form.offerBannerCode}
              onChange={(e) =>
                setForm({
                  ...form,
                  offerBannerCode: e.target.value.toUpperCase(),
                })
              }
              placeholder="WELCOME10"
              className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm font-mono uppercase"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink mb-1">
              CTA Button Text
            </label>
            <input
              value={form.offerBannerCtaText}
              onChange={(e) =>
                setForm({ ...form, offerBannerCtaText: e.target.value })
              }
              placeholder="Shop & Apply Offer"
              className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-ink mb-1">
              Offer Headline
            </label>
            <input
              value={form.offerBannerTitle}
              onChange={(e) =>
                setForm({ ...form, offerBannerTitle: e.target.value })
              }
              placeholder="First Order Special: Get 10% Off Daily Essentials"
              className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink mb-1">
              Offer CTA Link
            </label>
            <input
              value={form.offerBannerCtaHref}
              onChange={(e) =>
                setForm({ ...form, offerBannerCtaHref: e.target.value })
              }
              placeholder="/products"
              className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-ink mb-1">
            Offer Description
          </label>
          <input
            value={form.offerBannerSubtitle}
            onChange={(e) =>
              setForm({ ...form, offerBannerSubtitle: e.target.value })
            }
            placeholder="Kotha customers ki welcome gift! Apply code WELCOME10 at checkout..."
            className="h-10 w-full rounded-md border border-hairline bg-canvas px-3 text-sm"
          />
        </div>
      </section>

      {/* Store Policies */}
      <section className="rounded-md border border-hairline bg-surface p-6 space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-ink">
          Store Policies
        </h2>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-ink mb-1">
              Shipping Policy *
            </label>
            <textarea
              rows={3}
              required
              value={form.policiesShipping}
              onChange={(e) =>
                setForm({ ...form, policiesShipping: e.target.value })
              }
              className="w-full rounded-md border border-hairline bg-canvas p-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink mb-1">
              Returns &amp; Exchanges Policy *
            </label>
            <textarea
              rows={3}
              required
              value={form.policiesReturns}
              onChange={(e) =>
                setForm({ ...form, policiesReturns: e.target.value })
              }
              className="w-full rounded-md border border-hairline bg-canvas p-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink mb-1">
              Privacy Policy *
            </label>
            <textarea
              rows={3}
              required
              value={form.policiesPrivacy}
              onChange={(e) =>
                setForm({ ...form, policiesPrivacy: e.target.value })
              }
              className="w-full rounded-md border border-hairline bg-canvas p-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink mb-1">
              Terms of Service *
            </label>
            <textarea
              rows={3}
              required
              value={form.policiesTerms}
              onChange={(e) =>
                setForm({ ...form, policiesTerms: e.target.value })
              }
              className="w-full rounded-md border border-hairline bg-canvas p-3 text-xs"
            />
          </div>
        </div>
      </section>

      {error && (
        <p className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
          {error}
        </p>
      )}
      {saved && (
        <p className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
          <CheckCircle2 className="h-4 w-4" />
          Business settings saved successfully.
        </p>
      )}

      <Button type="submit" size="lg" loading={saving || Boolean(uploadingField)}>
        Save Business Settings
      </Button>
    </form>
  );
}

