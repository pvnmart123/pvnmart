import { NextResponse } from "next/server";
import { AuthError, requireAdmin } from "@/lib/auth/guards";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { productSchema } from "@/lib/validations/schemas";

export async function POST(request: Request) {
  try {
    await requireAdmin();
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

    const baseRow = {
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

    let { data: product, error } = await supabase
      .from("products")
      .insert({
        ...baseRow,
        telugu_name: v.teluguName || "",
        search_keywords: v.searchKeywords || "",
      })
      .select("*")
      .single();

    if (error && error.code === "42703") {
      ({ data: product, error } = await supabase
        .from("products")
        .insert(baseRow)
        .select("*")
        .single());
    }

    if (error || !product) {
      return NextResponse.json(
        { error: error?.message ?? "Failed to create product." },
        { status: 400 }
      );
    }

    if (v.images.length > 0) {
      const hasPrimary = v.images.some((img) => img.isPrimary);
      const imageRows = v.images.map((img, idx) => ({
        product_id: product.id,
        image_url: img.imageUrl,
        alt_text: img.altText || v.name,
        sort_order: idx,
        is_primary: hasPrimary ? img.isPrimary : idx === 0,
      }));

      await supabase.from("product_images").insert(imageRows);
    }

    return NextResponse.json({ product });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to create product." },
      { status: 500 }
    );
  }
}

