import { NextResponse } from "next/server";
import { AuthError, requireAdmin } from "@/lib/auth/guards";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { categorySchema } from "@/lib/validations/schemas";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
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
    const { error } = await supabase
      .from("categories")
      .update({
        name: v.name,
        slug: v.slug,
        description: v.description,
        image_url: v.imageUrl || null,
        sort_order: v.sortOrder,
        is_active: v.isActive,
      })
      .eq("id", id);

    if (error) {
      return NextResponse.json(
        { error: error.message || "Failed to update category." },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to update category." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const supabase = await createServerSupabaseClient();

    // Safe delete check: refuse deletion if products reference this category
    const { count } = await supabase
      .from("products")
      .select("id", { count: "exact", head: true })
      .eq("category_id", id);

    if ((count ?? 0) > 0) {
      return NextResponse.json(
        {
          error: `Cannot delete category because ${count} product(s) still belong to it. Reassign those products or deactivate the category instead.`,
        },
        { status: 400 }
      );
    }

    const { error } = await supabase.from("categories").delete().eq("id", id);
    if (error) {
      return NextResponse.json(
        { error: "Failed to delete category." },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to delete category." },
      { status: 500 }
    );
  }
}

