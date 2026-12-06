import { NextResponse } from "next/server";
import { AuthError, requireAdmin } from "@/lib/auth/guards";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { productSchema } from "@/lib/validations/schemas";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    const parsed = productSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid product data." },
        { status: 400 }
      );
    }

    const v = parsed.data;
    const supabase = await createServerSupabaseClient();

    const baseUpdate = {
      name: v.name,
      slug: v.slug,
      category_id: v.categoryId || null,
      short_description: v.shortDescription,
      description: v.description,
      price: v.price,
      sale_price: v.salePrice,
      sku: v.sku || null,
      stock: v.stock,
      low_stock_threshold: v.lowStockThreshold,
      is_visible: v.isVisible,
      is_featured: v.isFeatured,
      is_bestseller: v.isBestseller,
      is_archived: v.isArchived,
    };

    let { error } = await supabase
      .from("products")
      .update({
        ...baseUpdate,
        telugu_name: v.teluguName || "",
        search_keywords: v.searchKeywords || "",
      })
      .eq("id", id);

    if (error && error.code === "42703") {
      ({ error } = await supabase
        .from("products")
        .update(baseUpdate)
        .eq("id", id));
    }

    if (error) {
      return NextResponse.json(
        { error: error.message || "Failed to update product." },
        { status: 400 }
      );
    }

    await supabase.from("product_images").delete().eq("product_id", id);

    if (v.images.length > 0) {
      const hasPrimary = v.images.some((img) => img.isPrimary);
      const imageRows = v.images.map((img, idx) => ({
        product_id: id,
        image_url: img.imageUrl,
        alt_text: img.altText || v.name,
        sort_order: idx,
        is_primary: hasPrimary ? img.isPrimary : idx === 0,
      }));
      await supabase.from("product_images").insert(imageRows);
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to update product." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const { searchParams } = new URL(request.url);
    const mode = searchParams.get("mode") || "archive";

    const supabase = await createServerSupabaseClient();

    if (mode === "hard") {
      const { error } = await supabase.from("products").delete().eq("id", id);
      if (error) {
        return NextResponse.json(
          { error: "Could not delete product. Archive it instead if linked to orders." },
          { status: 400 }
        );
      }
      return NextResponse.json({ ok: true });
    }

    const { error } = await supabase
      .from("products")
      .update({ is_archived: true, is_visible: false })
      .eq("id", id);

    if (error) {
      return NextResponse.json(
        { error: "Failed to archive product." },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to remove product." },
      { status: 500 }
    );
  }
}

