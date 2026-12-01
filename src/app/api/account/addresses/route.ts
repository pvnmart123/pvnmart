import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { addressSchema } from "@/lib/validations/schemas";

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Not configured." }, { status: 503 });
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = addressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid address." },
      { status: 400 }
    );
  }

  const v = parsed.data;

  if (v.isDefault) {
    await supabase
      .from("addresses")
      .update({ is_default: false })
      .eq("user_id", user.id);
  }

  const { data, error } = await supabase
    .from("addresses")
    .insert({
      user_id: user.id,
      label: v.label,
      recipient_name: v.recipientName,
      phone: v.phone,
      address_line1: v.addressLine1,
      address_line2: v.addressLine2 || "",
      city: v.city,
      state: v.state,
      postal_code: v.postalCode,
      is_default: v.isDefault,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json(
      { error: "Failed to save address." },
      { status: 500 }
    );
  }

  return NextResponse.json({ address: data });
}

