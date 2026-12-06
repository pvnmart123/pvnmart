import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { checkoutSchema } from "@/lib/validations/schemas";
import { sendOrderPlacedEmail } from "@/lib/email/resend";

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 503 }
    );
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "Authentication required to place an order." },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Invalid checkout details.",
        issues: parsed.error.issues,
      },
      { status: 400 }
    );
  }

  const data = parsed.data;

  // Enforce proof ownership for manual UPI orders
  if (data.paymentMethod === "upi") {
    const path = data.screenshotPath?.trim() ?? "";
    if (!path.startsWith(`${user.id}/`)) {
      return NextResponse.json(
        { error: "Invalid payment proof path." },
        { status: 403 }
      );
    }
  }

  const rpcItems = data.items.map((item) => ({
    product_id: item.productId,
    quantity: item.quantity,
  }));

  const baseRpcArgs = {
    p_user_id: user.id,
    p_idempotency_key: data.idempotencyKey,
    p_customer_name: data.customerName,
    p_customer_phone: data.customerPhone,
    p_customer_email: data.customerEmail || user.email || "",
    p_address_line1: data.addressLine1,
    p_address_line2: data.addressLine2 || "",
    p_city: data.city,
    p_state: data.state,
    p_postal_code: data.postalCode,
    p_order_notes: data.orderNotes || "",
    p_payment_method: data.paymentMethod,
    p_items: rpcItems,
    p_utr_reference:
      data.paymentMethod === "upi" ? data.utrReference || null : null,
    p_screenshot_path:
      data.paymentMethod === "upi" ? data.screenshotPath || null : null,
  };

  const couponCode = data.couponCode?.trim().toUpperCase() || null;

  let { data: rpcResult, error: rpcError } = await supabase.rpc(
    "create_order_atomic",
    {
      ...baseRpcArgs,
      p_coupon_code: couponCode,
    }
  );

  // Backwards-compatible fallback if migration 0006 has not run yet and no coupon was used
  if (
    rpcError &&
    !couponCode &&
    (rpcError.code === "PGRST202" || rpcError.message?.includes("p_coupon_code"))
  ) {
    ({ data: rpcResult, error: rpcError } = await supabase.rpc(
      "create_order_atomic",
      baseRpcArgs
    ));
  }

  if (rpcError) {
    const msg = rpcError.message || "Unable to place order.";
    const status = msg.includes("INSUFFICIENT_STOCK") ||
      msg.includes("PRODUCT_UNAVAILABLE") ||
      msg.includes("COD_DISABLED") ||
      msg.includes("MISSING_") ||
      msg.includes("EMPTY_CART") ||
      msg.includes("COUPON_")
      ? 400
      : msg.includes("UNAUTHORIZED")
      ? 403
      : 500;

    return NextResponse.json({ error: msg }, { status });
  }

  const created = Array.isArray(rpcResult) ? rpcResult[0] : rpcResult;
  if (!created) {
    return NextResponse.json(
      { error: "Order creation returned no confirmation." },
      { status: 500 }
    );
  }

  await sendOrderPlacedEmail(created.order_id);

  return NextResponse.json({
    orderId: created.order_id,
    orderNumber: created.order_number,
    paymentStatus: created.payment_status,
    orderStatus: created.order_status,
    totalAmount: Number(created.total_amount),
  });
}

