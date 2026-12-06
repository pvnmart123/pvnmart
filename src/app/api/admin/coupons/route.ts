import { NextResponse } from "next/server";
import { AuthError, requireAdmin } from "@/lib/auth/guards";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { couponSchema } from "@/lib/validations/schemas";

export async function GET() {
  try {
    await requireAdmin();
    const supabase = await createServerSupabaseClient();

    const { data, error } = await supabase
      .from("coupons")
      .select("*, product:product_id(id, name)")
      .order("created_at", { ascending: false });

    if (error) {
      if (error.code === "42P01") {
        return NextResponse.json({ coupons: [], migrationRequired: true });
      }
      return NextResponse.json(
        { error: error.message || "Failed to load coupons." },
        { status: 400 }
      );
    }

    const coupons = (data ?? []).map((row) => {
      const prod = row.product as { id: string; name: string } | null;
      return {
        ...row,
        product_name: prod?.name ?? null,
      };
    });

    return NextResponse.json({ coupons });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to load coupons." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const body = await request.json().catch(() => null);
    const parsed = couponSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid coupon data." },
        { status: 400 }
      );
    }

    const v = parsed.data;
    const supabase = await createServerSupabaseClient();

    const { data, error } = await supabase
      .from("coupons")
      .insert({
        code: v.code.trim().toUpperCase(),
        description: v.description,
        discount_percent: v.discountPercent,
        product_id: v.productId || null,
        min_order_amount: v.minOrderAmount,
        new_users_only: v.newUsersOnly,
        max_uses: v.maxUses,
        expires_at: v.expiresAt ? new Date(v.expiresAt).toISOString() : null,
        is_active: v.isActive,
      })
      .select("*, product:product_id(id, name)")
      .single();

    if (error) {
      if (error.code === "42P01") {
        return NextResponse.json(
          { error: "Please run migration 0006_coupons_and_offer_banner.sql in Supabase first." },
          { status: 400 }
        );
      }
      if (error.code === "23505") {
        return NextResponse.json(
          { error: `Coupon code "${v.code}" already exists.` },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { error: error.message || "Unable to create coupon." },
        { status: 400 }
      );
    }

    const prod = data.product as { id: string; name: string } | null;
    return NextResponse.json(
      { coupon: { ...data, product_name: prod?.name ?? null } },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to create coupon." },
      { status: 500 }
    );
  }
}

