import { NextResponse } from "next/server";
import { AuthError, requireAdmin } from "@/lib/auth/guards";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { adminPaymentActionSchema } from "@/lib/validations/schemas";
import {
  sendPaymentRejectedEmail,
  sendPaymentVerifiedEmail,
} from "@/lib/email/resend";

export async function POST(
  request: Request,
  context: { params: Promise<{ orderId: string }> }
) {
  try {
    const { user } = await requireAdmin();
    const { orderId } = await context.params;
    const body = await request.json().catch(() => null);

    const parsed = adminPaymentActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid payload." },
        { status: 400 }
      );
    }

    const supabase = await createServerSupabaseClient();

    if (parsed.data.action === "verify") {
      const { error } = await supabase.rpc("admin_verify_payment", {
        p_order_id: orderId,
        p_admin_id: user.id,
        p_note: parsed.data.note ?? null,
      });

      if (error) {
        return NextResponse.json(
          { error: error.message || "Failed to verify payment." },
          { status: 400 }
        );
      }

      await sendPaymentVerifiedEmail(orderId);

      return NextResponse.json({ ok: true, status: "verified" });
    } else {
      const { error } = await supabase.rpc("admin_reject_payment", {
        p_order_id: orderId,
        p_admin_id: user.id,
        p_reason: parsed.data.reason,
      });

      if (error) {
        return NextResponse.json(
          { error: error.message || "Failed to reject payment." },
          { status: 400 }
        );
      }

      await sendPaymentRejectedEmail(orderId, parsed.data.reason);

      return NextResponse.json({ ok: true, status: "rejected" });
    }
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Verification request failed." },
      { status: 500 }
    );
  }
}

