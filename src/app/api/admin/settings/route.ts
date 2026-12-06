import { NextResponse } from "next/server";
import { AuthError, requireAdmin } from "@/lib/auth/guards";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { storeSettingsSchema } from "@/lib/validations/schemas";

export async function PATCH(request: Request) {
  try {
    await requireAdmin();
    const body = await request.json().catch(() => null);
    const parsed = storeSettingsSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid settings." },
        { status: 400 }
      );
    }

    const v = parsed.data;
    const supabase = await createServerSupabaseClient();

    const baseUpdate = {
      store_name: v.storeName,
      store_tagline: v.storeTagline,
      logo_url: v.logoUrl || null,
      hero_title: v.heroTitle,
      hero_subtitle: v.heroSubtitle,
      hero_cta_text: v.heroCtaText,
      hero_cta_href: v.heroCtaHref,
      hero_image_url: v.heroImageUrl || null,
      promo_title: v.promoTitle,
      promo_description: v.promoDescription,
      promo_cta_text: v.promoCtaText,
      promo_cta_href: v.promoCtaHref,
      contact_email: v.contactEmail,
      contact_phone: v.contactPhone,
      support_hours: v.supportHours,
      store_address: v.storeAddress,
      upi_id: v.upiId,
      upi_payee_name: v.upiPayeeName,
      upi_qr_url: v.upiQrUrl || null,
      shipping_charge: v.shippingCharge,
      free_shipping_threshold: v.freeShippingThreshold,
      cod_enabled: v.codEnabled,
      cod_default_order_status: v.codDefaultOrderStatus,
      allowed_proof_formats: v.allowedProofFormats,
      max_proof_size_mb: v.maxProofSizeMb,
      newsletter_enabled: v.newsletterEnabled,
      policies_shipping: v.policiesShipping,
      policies_returns: v.policiesReturns,
      policies_privacy: v.policiesPrivacy,
      policies_terms: v.policiesTerms,
    };

    const extendedUpdate = {
      ...baseUpdate,
      offer_banner_enabled: v.offerBannerEnabled,
      offer_banner_badge: v.offerBannerBadge,
      offer_banner_title: v.offerBannerTitle,
      offer_banner_subtitle: v.offerBannerSubtitle,
      offer_banner_code: v.offerBannerCode.toUpperCase(),
      offer_banner_cta_text: v.offerBannerCtaText,
      offer_banner_cta_href: v.offerBannerCtaHref,
    };

    let { error } = await supabase
      .from("store_settings")
      .update(extendedUpdate)
      .eq("id", 1);

    if (error?.code === "42703") {
      ({ error } = await supabase
        .from("store_settings")
        .update(baseUpdate)
        .eq("id", 1));
    }

    if (error) {
      return NextResponse.json(
        { error: error.message || "Failed to save settings." },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to save settings." },
      { status: 500 }
    );
  }
}

