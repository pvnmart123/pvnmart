import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  DEMO_GROCERY_CATEGORIES,
  DEMO_GROCERY_PRODUCTS,
  DEMO_GROCERY_SETTINGS,
} from "@/lib/data/demo-grocery";
import type {
  Address,
  Category,
  Order,
  Product,
  Profile,
  StoreSettings,
} from "@/types/database";

export const DEFAULT_STORE_SETTINGS: StoreSettings = DEMO_GROCERY_SETTINGS;

export async function getStoreSettings(): Promise<StoreSettings> {
  if (!isSupabaseConfigured()) {
    return DEFAULT_STORE_SETTINGS;
  }
  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from("store_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();

    if (error || !data) {
      return DEFAULT_STORE_SETTINGS;
    }
    return {
      ...DEFAULT_STORE_SETTINGS,
      ...(data as Partial<StoreSettings>),
    } as StoreSettings;
  } catch {
    return DEFAULT_STORE_SETTINGS;
  }
}

function getDemoPublicProducts(options: ProductQueryOptions = {}): {
  products: Product[];
  total: number;
} {
  let list = [...DEMO_GROCERY_PRODUCTS];

  if (options.categorySlug) {
    list = list.filter((p) => p.category?.slug === options.categorySlug);
  }
  if (options.featuredOnly) {
    list = list.filter((p) => p.is_featured);
  }
  if (options.bestsellerOnly) {
    list = list.filter((p) => p.is_bestseller);
  }
  if (options.search && options.search.trim().length > 0) {
    const q = options.search.trim().toLowerCase();
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.telugu_name?.toLowerCase().includes(q) ?? false) ||
        (p.search_keywords?.toLowerCase().includes(q) ?? false) ||
        p.short_description.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        (p.category?.name.toLowerCase().includes(q) ?? false)
    );
  }

  switch (options.sort) {
    case "price_asc":
      list.sort(
        (a, b) => (a.sale_price ?? a.price) - (b.sale_price ?? b.price)
      );
      break;
    case "price_desc":
      list.sort(
        (a, b) => (b.sale_price ?? b.price) - (a.sale_price ?? a.price)
      );
      break;
    case "newest":
    default:
      list.sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
      break;
  }

  const page = Math.max(1, options.page ?? 1);
  const limit = Math.min(48, Math.max(1, options.limit ?? 12));
  const from = (page - 1) * limit;
  return {
    products: list.slice(from, from + limit),
    total: list.length,
  };
}

export async function getActiveCategories(): Promise<Category[]> {
  if (!isSupabaseConfigured()) return DEMO_GROCERY_CATEGORIES;
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (error || !data) return [];
  return data as Category[];
}

export interface ProductQueryOptions {
  categorySlug?: string;
  search?: string;
  sort?: "newest" | "price_asc" | "price_desc";
  featuredOnly?: boolean;
  bestsellerOnly?: boolean;
  page?: number;
  limit?: number;
}

export async function getPublicProducts(options: ProductQueryOptions = {}): Promise<{
  products: Product[];
  total: number;
}> {
  if (!isSupabaseConfigured()) return getDemoPublicProducts(options);

  const supabase = await createServerSupabaseClient();
  const page = Math.max(1, options.page ?? 1);
  const limit = Math.min(48, Math.max(1, options.limit ?? 12));
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  let categoryId: string | null = null;
  if (options.categorySlug) {
    const { data: cat } = await supabase
      .from("categories")
      .select("id")
      .eq("slug", options.categorySlug)
      .eq("is_active", true)
      .maybeSingle();
    if (!cat) {
      return { products: [], total: 0 };
    }
    categoryId = cat.id;
  }

  const buildBaseQuery = () => {
    let q = supabase
      .from("products")
      .select(
        `
      *,
      category:categories(*),
      images:product_images(*)
    `,
        { count: "exact" }
      )
      .eq("is_visible", true)
      .eq("is_archived", false);

    if (categoryId) {
      q = q.eq("category_id", categoryId);
    }
    if (options.featuredOnly) {
      q = q.eq("is_featured", true);
    }
    if (options.bestsellerOnly) {
      q = q.eq("is_bestseller", true);
    }
    return q;
  };

  const applySortAndRange = (q: ReturnType<typeof buildBaseQuery>) => {
    let sorted = q;
    switch (options.sort) {
      case "price_asc":
        sorted = sorted.order("price", { ascending: true });
        break;
      case "price_desc":
        sorted = sorted.order("price", { ascending: false });
        break;
      case "newest":
      default:
        sorted = sorted.order("created_at", { ascending: false });
        break;
    }
    return sorted.range(from, to);
  };

  let query = buildBaseQuery();
  const searchTerm = options.search?.trim() || "";
  if (searchTerm.length > 0) {
    query = query.or(
      `name.ilike.%${searchTerm}%,short_description.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%,telugu_name.ilike.%${searchTerm}%,search_keywords.ilike.%${searchTerm}%`
    );
  }

  let { data, error, count } = await applySortAndRange(query);

  // Fallback gracefully if migration 0005_telugu_and_local.sql has not been executed yet
  if (error && searchTerm.length > 0 && error.code === "42703") {
    const fallbackQuery = buildBaseQuery().or(
      `name.ilike.%${searchTerm}%,short_description.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%`
    );
    ({ data, error, count } = await applySortAndRange(fallbackQuery));
  }

  if (error || !data) {
    return { products: [], total: 0 };
  }

  const normalized = (data as Product[]).map((p) => ({
    ...p,
    images: [...(p.images ?? [])].sort((a, b) => {
      if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
      return a.sort_order - b.sort_order;
    }),
  }));

  return { products: normalized, total: count ?? normalized.length };
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  if (!isSupabaseConfigured()) {
    return DEMO_GROCERY_PRODUCTS.find((p) => p.slug === slug) ?? null;
  }
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("products")
    .select(
      `
      *,
      category:categories(*),
      images:product_images(*)
    `
    )
    .eq("slug", slug)
    .eq("is_visible", true)
    .eq("is_archived", false)
    .maybeSingle();

  if (error || !data) return null;

  const product = data as Product;
  product.images = [...(product.images ?? [])].sort((a, b) => {
    if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
    return a.sort_order - b.sort_order;
  });

  return product;
}

export async function getRelatedProducts(
  product: Product,
  limit = 4
): Promise<Product[]> {
  if (!isSupabaseConfigured()) {
    const sameCat = DEMO_GROCERY_PRODUCTS.filter(
      (p) => p.id !== product.id && p.category_id === product.category_id
    );
    const others = DEMO_GROCERY_PRODUCTS.filter(
      (p) => p.id !== product.id && p.category_id !== product.category_id
    );
    return [...sameCat, ...others].slice(0, limit);
  }
  const supabase = await createServerSupabaseClient();

  let query = supabase
    .from("products")
    .select(
      `
      *,
      category:categories(*),
      images:product_images(*)
    `
    )
    .eq("is_visible", true)
    .eq("is_archived", false)
    .neq("id", product.id)
    .limit(limit);

  if (product.category_id) {
    query = query.eq("category_id", product.category_id);
  }

  const { data, error } = await query.order("created_at", { ascending: false });
  if (error || !data) return [];

  return (data as Product[]).map((p) => ({
    ...p,
    images: [...(p.images ?? [])].sort((a, b) => {
      if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
      return a.sort_order - b.sort_order;
    }),
  }));
}

export async function getCustomerProfile(userId: string): Promise<Profile | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();
  return (data as Profile) ?? null;
}

export async function getCustomerAddresses(userId: string): Promise<Address[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("addresses")
    .select("*")
    .eq("user_id", userId)
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: false });
  return (data as Address[]) ?? [];
}

export async function getCustomerOrders(userId: string): Promise<Order[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("orders")
    .select(
      `
      *,
      items:order_items(*),
      payment_submission:payment_submissions(*)
    `
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (!data) return [];
  return data.map((row) => ({
    ...(row as Order),
    payment_submission: Array.isArray(row.payment_submission)
      ? row.payment_submission[0] ?? null
      : row.payment_submission ?? null,
  }));
}

export async function getCustomerOrderById(
  orderId: string,
  userId: string
): Promise<Order | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("orders")
    .select(
      `
      *,
      items:order_items(*),
      payment_submission:payment_submissions(*),
      status_history:order_status_history(*)
    `
    )
    .eq("id", orderId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !data) return null;

  const order = data as Order;
  const rawSub = (data as { payment_submission?: unknown }).payment_submission;
  order.payment_submission = Array.isArray(rawSub)
    ? (rawSub[0] as Order["payment_submission"]) ?? null
    : (rawSub as Order["payment_submission"]) ?? null;
  order.status_history = [...(order.status_history ?? [])].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );

  return order;
}

