import { NextResponse } from "next/server";
import { AuthError, requireAdmin } from "@/lib/auth/guards";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { adminOrderStatusSchema } from "@/lib/validations/schemas";
import { sendOrderStatusEmail } from "@/lib/email/resend";

export async function POST(
  request: Request,
  context: { params: Promise<{ orderId: string }> }
) {
  try {
    const { user } = await requireAdmin();
    const { orderId } = await context.params;
    const body = await request.json().catch(() => null);

    const parsed = adminOrderStatusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid status update." },
        { status: 400 }
      );
    }

    const supabase = await createServerSupabaseClient();
    const { error } = await supabase.rpc("admin_update_order_status", {
      p_order_id: orderId,
      p_admin_id: user.id,
      p_new_status: parsed.data.orderStatus,
      p_mark_cod_paid: Boolean(parsed.data.markCodPaid),
      p_note: parsed.data.note ?? null,
    });

    if (error) {
      return NextResponse.json(
        { error: error.message || "Invalid status transition." },
        { status: 400 }
      );
    }

    await sendOrderStatusEmail(orderId, parsed.data.orderStatus);

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to update order status." },
      { status: 500 }
    );
  }
}

