import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { couponValidateSchema } from "@/lib/validations/schemas";
import { formatINR } from "@/lib/format";

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Coupons require an active store database connection." },
      { status: 503 }
    );
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const body = await request.json().catch(() => null);
  const parsed = couponValidateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Enter a valid coupon code." },
      { status: 400 }
    );
  }

  const normalizedCode = parsed.data.code.trim().toUpperCase();

  const { data: coupon, error: couponError } = await supabase
    .from("coupons")
    .select("*, product:product_id(id, name)")
    .ilike("code", normalizedCode)
    .maybeSingle();

  if (couponError) {
    if (couponError.code === "42P01") {
      return NextResponse.json(
        { error: "Coupons table is not configured yet." },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: "Unable to verify coupon." }, { status: 400 });
  }

  if (!coupon || !coupon.is_active) {
    return NextResponse.json(
      { error: `Coupon "${normalizedCode}" is invalid or inactive.` },
      { status: 404 }
    );
  }

  if (coupon.expires_at && new Date(coupon.expires_at).getTime() < Date.now()) {
    return NextResponse.json(
      { error: `Coupon "${normalizedCode}" has expired.` },
      { status: 400 }
    );
  }

  if (coupon.max_uses !== null && coupon.used_count >= coupon.max_uses) {
    return NextResponse.json(
      { error: `Coupon "${normalizedCode}" has reached its usage limit.` },
      { status: 400 }
    );
  }

  if (coupon.new_users_only && user) {
    const { count } = await supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .neq("order_status", "cancelled");

    if ((count ?? 0) > 0) {
      return NextResponse.json(
        { error: `Coupon "${normalizedCode}" is only valid on your first order.` },
        { status: 400 }
      );
    }
  }

  const productIds = parsed.data.items.map((i) => i.productId);
  const { data: products, error: prodError } = await supabase
    .from("products")
    .select("id, name, price, sale_price")
    .in("id", productIds);

  if (prodError || !products) {
    return NextResponse.json(
      { error: "Unable to compute cart eligibility." },
      { status: 400 }
    );
  }

  const prodMap = new Map(products.map((p) => [p.id, p]));
  let subtotal = 0;
  let eligibleSubtotal = 0;

  for (const item of parsed.data.items) {
    const prod = prodMap.get(item.productId);
    if (!prod) continue;
    const unitPrice = prod.sale_price !== null ? Number(prod.sale_price) : Number(prod.price);
    const lineTotal = unitPrice * item.quantity;
    subtotal += lineTotal;
    if (!coupon.product_id || coupon.product_id === prod.id) {
      eligibleSubtotal += lineTotal;
    }
  }

  if (subtotal < Number(coupon.min_order_amount)) {
    return NextResponse.json(
      {
        error: `Add ${formatINR(Number(coupon.min_order_amount) - subtotal)} more to meet the minimum order of ${formatINR(Number(coupon.min_order_amount))}.`,
      },
      { status: 400 }
    );
  }

  const linkedProduct = coupon.product as { id: string; name: string } | null;
  if (coupon.product_id && eligibleSubtotal <= 0) {
    return NextResponse.json(
      {
        error: `Add "${linkedProduct?.name ?? "the qualifying product"}" to your cart to apply this coupon.`,
      },
      { status: 400 }
    );
  }

  const discountAmount =
    Math.round(
      Math.min(subtotal, (eligibleSubtotal * Number(coupon.discount_percent)) / 100) *
        100
    ) / 100;

  return NextResponse.json({
    valid: true,
    code: coupon.code,
    discountPercent: Number(coupon.discount_percent),
    productId: coupon.product_id ?? null,
    targetProductName: linkedProduct?.name ?? null,
    discountAmount,
    message: linkedProduct
      ? `${coupon.discount_percent}% off applied to ${linkedProduct.name}`
      : `${coupon.discount_percent}% discount applied!`,
  });
}

