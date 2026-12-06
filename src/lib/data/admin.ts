import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { Category, Order, Product, SupportQuery } from "@/types/database";

export interface AdminDashboardStats {
  totalOrders: number;
  verifiedRevenue: number;
  pendingVerifications: number;
  confirmedOrders: number;
  pendingFulfilment: number;
  lowStockProducts: Product[];
  recentOrders: Order[];
}

export async function getAdminDashboardStats(): Promise<AdminDashboardStats> {
  if (!isSupabaseConfigured()) {
    return {
      totalOrders: 0,
      verifiedRevenue: 0,
      pendingVerifications: 0,
      confirmedOrders: 0,
      pendingFulfilment: 0,
      lowStockProducts: [],
      recentOrders: [],
    };
  }

  const supabase = await createServerSupabaseClient();

  const [ordersRes, productsRes] = await Promise.all([
    supabase
      .from("orders")
      .select("*, items:order_items(*)")
      .order("created_at", { ascending: false }),
    supabase
      .from("products")
      .select("*, category:categories(*), images:product_images(*)")
      .eq("is_archived", false)
      .order("stock", { ascending: true }),
  ]);

  const orders = (ordersRes.data as Order[]) ?? [];
  const products = (productsRes.data as Product[]) ?? [];

  const verifiedRevenue = orders
    .filter((o) => o.payment_status === "verified" && o.order_status !== "cancelled")
    .reduce((sum, o) => sum + Number(o.total_amount), 0);

  const pendingVerifications = orders.filter(
    (o) => o.payment_method === "upi" && o.payment_status === "pending_verification"
  ).length;

  const confirmedOrders = orders.filter(
    (o) => o.order_status === "confirmed"
  ).length;

  const pendingFulfilment = orders.filter((o) =>
    ["confirmed", "pending_processing", "packed"].includes(o.order_status)
  ).length;

  const lowStockProducts = products
    .filter((p) => p.stock <= p.low_stock_threshold)
    .slice(0, 8);

  return {
    totalOrders: orders.length,
    verifiedRevenue,
    pendingVerifications,
    confirmedOrders,
    pendingFulfilment,
    lowStockProducts,
    recentOrders: orders.slice(0, 8),
  };
}

export async function getAdminProducts(): Promise<Product[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("products")
    .select("*, category:categories(*), images:product_images(*)")
    .order("created_at", { ascending: false });

  return ((data as Product[]) ?? []).map((p) => ({
    ...p,
    images: [...(p.images ?? [])].sort((a, b) => {
      if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
      return a.sort_order - b.sort_order;
    }),
  }));
}

export async function getAdminProductById(id: string): Promise<Product | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("products")
    .select("*, category:categories(*), images:product_images(*)")
    .eq("id", id)
    .maybeSingle();

  if (!data) return null;
  const product = data as Product;
  product.images = [...(product.images ?? [])].sort((a, b) => {
    if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
    return a.sort_order - b.sort_order;
  });
  return product;
}

export async function getAdminCategories(): Promise<Category[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("categories")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });
  return (data as Category[]) ?? [];
}

export interface AdminOrderFilters {
  search?: string;
  paymentMethod?: string;
  paymentStatus?: string;
  orderStatus?: string;
  dateFrom?: string;
  dateTo?: string;
}

export async function getAdminOrders(
  filters: AdminOrderFilters = {}
): Promise<Order[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createServerSupabaseClient();

  let query = supabase
    .from("orders")
    .select(
      `
      *,
      items:order_items(*),
      payment_submission:payment_submissions(*)
    `
    )
    .order("created_at", { ascending: false });

  if (filters.paymentMethod && filters.paymentMethod !== "all") {
    query = query.eq("payment_method", filters.paymentMethod);
  }
  if (filters.paymentStatus && filters.paymentStatus !== "all") {
    query = query.eq("payment_status", filters.paymentStatus);
  }
  if (filters.orderStatus && filters.orderStatus !== "all") {
    query = query.eq("order_status", filters.orderStatus);
  }
  if (filters.dateFrom) {
    query = query.gte("created_at", `${filters.dateFrom}T00:00:00.000Z`);
  }
  if (filters.dateTo) {
    query = query.lte("created_at", `${filters.dateTo}T23:59:59.999Z`);
  }
  if (filters.search && filters.search.trim().length > 0) {
    const q = filters.search.trim();
    query = query.or(
      `order_number.ilike.%${q}%,customer_name.ilike.%${q}%,customer_phone.ilike.%${q}%`
    );
  }

  const { data } = await query;
  if (!data) return [];

  return data.map((row) => ({
    ...(row as Order),
    payment_submission: Array.isArray(row.payment_submission)
      ? row.payment_submission[0] ?? null
      : row.payment_submission ?? null,
  }));
}

export async function getAdminOrderById(id: string): Promise<Order | null> {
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
    .eq("id", id)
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

export async function getPendingUpiVerifications(): Promise<Order[]> {
  return getAdminOrders({
    paymentMethod: "upi",
    paymentStatus: "pending_verification",
  });
}

export async function getAdminSupportQueries(): Promise<SupportQuery[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from("support_queries")
      .select("*")
      .order("created_at", { ascending: false });

    if (error || !data) return [];
    return data as SupportQuery[];
  } catch {
    return [];
  }
}

export async function getOpenSupportQueryCount(): Promise<number> {
  if (!isSupabaseConfigured()) return 0;
  try {
    const supabase = await createServerSupabaseClient();
    const { count, error } = await supabase
      .from("support_queries")
      .select("id", { count: "exact", head: true })
      .in("status", ["open", "in_progress"]);

    if (error || typeof count !== "number") return 0;
    return count;
  } catch {
    return 0;
  }
}

