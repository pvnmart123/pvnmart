import { createClient } from "@supabase/supabase-js";
import { getSupabasePublicConfig, isSupabaseConfigured } from "@/lib/supabase/config";
import {
  DEMO_GROCERY_CATEGORIES,
  DEMO_GROCERY_PRODUCTS,
} from "@/lib/data/demo-grocery";
import type { Category, Product, ProductImage } from "@/types/database";

const DEFAULT_SITE_URL = "https://www.pvnmart.com";

export function getSiteBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) return DEFAULT_SITE_URL;
  try {
    return new URL(raw).origin;
  } catch {
    return DEFAULT_SITE_URL;
  }
}

function getStatelessPublicClient() {
  const { url, anonKey } = getSupabasePublicConfig();
  return createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export interface SeoCategoryEntry {
  slug: string;
  name: string;
  description: string;
  updated_at: string;
}

export interface SeoProductEntry {
  slug: string;
  name: string;
  updated_at: string;
}

export async function getPublicCatalogForSeo(): Promise<{
  categories: SeoCategoryEntry[];
  products: SeoProductEntry[];
}> {
  if (!isSupabaseConfigured()) {
    return {
      categories: DEMO_GROCERY_CATEGORIES.map((c) => ({
        slug: c.slug,
        name: c.name,
        description: c.description,
        updated_at: c.updated_at,
      })),
      products: DEMO_GROCERY_PRODUCTS.map((p) => ({
        slug: p.slug,
        name: p.name,
        updated_at: p.updated_at,
      })),
    };
  }

  try {
    const supabase = getStatelessPublicClient();
    const [{ data: categories }, { data: products }] = await Promise.all([
      supabase
        .from("categories")
        .select("slug, name, description, updated_at")
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
      supabase
        .from("products")
        .select("slug, name, updated_at")
        .eq("is_visible", true)
        .eq("is_archived", false)
        .order("updated_at", { ascending: false }),
    ]);

    return {
      categories: (categories ?? []) as SeoCategoryEntry[],
      products: (products ?? []) as SeoProductEntry[],
    };
  } catch {
    return {
      categories: DEMO_GROCERY_CATEGORIES.map((c) => ({
        slug: c.slug,
        name: c.name,
        description: c.description,
        updated_at: c.updated_at,
      })),
      products: DEMO_GROCERY_PRODUCTS.map((p) => ({
        slug: p.slug,
        name: p.name,
        updated_at: p.updated_at,
      })),
    };
  }
}

export async function getPublicProductSeo(slug: string): Promise<Product | null> {
  if (!isSupabaseConfigured()) {
    return DEMO_GROCERY_PRODUCTS.find((p) => p.slug === slug) ?? null;
  }

  try {
    const supabase = getStatelessPublicClient();
    let { data: product, error } = await supabase
      .from("products")
      .select(
        "id, category_id, name, slug, telugu_name, short_description, description, price, sale_price, sku, stock, is_visible, is_archived, created_at, updated_at, category:categories(*)"
      )
      .eq("slug", slug)
      .eq("is_visible", true)
      .eq("is_archived", false)
      .maybeSingle();

    if (error?.code === "42703") {
      ({ data: product, error } = await supabase
        .from("products")
        .select(
          "id, category_id, name, slug, short_description, description, price, sale_price, sku, stock, is_visible, is_archived, created_at, updated_at, category:categories(*)"
        )
        .eq("slug", slug)
        .eq("is_visible", true)
        .eq("is_archived", false)
        .maybeSingle());
    }

    if (error || !product) return null;

    const { data: images } = await supabase
      .from("product_images")
      .select("*")
      .eq("product_id", product.id)
      .order("is_primary", { ascending: false })
      .order("sort_order", { ascending: true });

    return {
      ...(product as unknown as Product),
      category: (product.category as unknown as Category | null) ?? null,
      images: (images ?? []) as ProductImage[],
    };
  } catch {
    return DEMO_GROCERY_PRODUCTS.find((p) => p.slug === slug) ?? null;
  }
}

