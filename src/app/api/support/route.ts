import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { supportQuerySchema } from "@/lib/validations/schemas";

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Support desk backend is not configured yet." },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const parsed = supportQuerySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Please check your query fields.",
        },
        { status: 400 }
      );
    }

    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { error } = await supabase.from("support_queries").insert({
      user_id: user?.id ?? null,
      name: parsed.data.name,
      email: parsed.data.email?.trim() || null,
      phone: parsed.data.phone?.trim() || null,
      subject: parsed.data.subject,
      message: parsed.data.message,
      status: "open",
    });

    if (error) {
      return NextResponse.json(
        {
          error:
            "Could not submit your query right now. Please run migration 0004_support_queries.sql if newly added.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}

