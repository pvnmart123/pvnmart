import { NextResponse } from "next/server";
import { AuthError, requireAdmin } from "@/lib/auth/guards";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { categorySchema } from "@/lib/validations/schemas";

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const body = await request.json().catch(() => null);
    const parsed = categorySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid category." },
        { status: 400 }
      );
    }

    const v = parsed.data;
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from("categories")
      .insert({
        name: v.name,
        slug: v.slug,
        description: v.description,
        image_url: v.imageUrl || null,
        sort_order: v.sortOrder,
        is_active: v.isActive,
      })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json(
        { error: error.message || "Failed to create category." },
        { status: 400 }
      );
    }

    return NextResponse.json({ category: data });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to create category." },
      { status: 500 }
    );
  }
}

