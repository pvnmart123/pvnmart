export type PaymentMethod = "upi" | "cod";

export type PaymentStatus =
  | "pending"
  | "pending_verification"
  | "verified"
  | "rejected";

export type OrderStatus =
  | "pending_payment_verification"
  | "pending_processing"
  | "confirmed"
  | "packed"
  | "shipped"
  | "delivered"
  | "cancelled";

export type AdminRole = "admin" | "super_admin";

export interface Profile {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdminUser {
  id: string;
  user_id: string;
  role: AdminRole;
  full_name: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image_url: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProductImage {
  id: string;
  product_id: string;
  image_url: string;
  alt_text: string;
  sort_order: number;
  is_primary: boolean;
  created_at: string;
}

export interface Product {
  id: string;
  category_id: string | null;
  name: string;
  slug: string;
  telugu_name?: string | null;
  search_keywords?: string | null;
  short_description: string;
  description: string;
  price: number;
  sale_price: number | null;
  sku: string | null;
  stock: number;
  low_stock_threshold: number;
  is_visible: boolean;
  is_featured: boolean;
  is_bestseller: boolean;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
  category?: Category | null;
  images?: ProductImage[];
}

export interface Address {
  id: string;
  user_id: string;
  label: string;
  recipient_name: string;
  phone: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  postal_code: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface StoreSettings {
  id: number;
  store_name: string;
  store_tagline: string;
  logo_url: string | null;
  hero_title: string;
  hero_subtitle: string;
  hero_cta_text: string;
  hero_cta_href: string;
  hero_image_url: string | null;
  promo_title: string;
  promo_description: string;
  promo_cta_text: string;
  promo_cta_href: string;
  contact_email: string;
  contact_phone: string;
  support_hours: string;
  store_address: string;
  upi_id: string;
  upi_payee_name: string;
  upi_qr_url: string | null;
  currency: "INR";
  shipping_charge: number;
  free_shipping_threshold: number;
  cod_enabled: boolean;
  cod_default_order_status: "confirmed" | "pending_processing";
  allowed_proof_formats: string[];
  max_proof_size_mb: number;
  newsletter_enabled: boolean;
  offer_banner_enabled?: boolean;
  offer_banner_badge?: string;
  offer_banner_title?: string;
  offer_banner_subtitle?: string;
  offer_banner_code?: string;
  offer_banner_cta_text?: string;
  offer_banner_cta_href?: string;
  policies_shipping: string;
  policies_returns: string;
  policies_privacy: string;
  policies_terms: string;
  created_at?: string;
  updated_at?: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name_snapshot: string;
  product_slug_snapshot: string | null;
  product_image_snapshot: string | null;
  unit_price_snapshot: number;
  quantity: number;
  line_total: number;
  created_at: string;
}

export interface PaymentSubmission {
  id: string;
  order_id: string;
  user_id: string;
  payment_method: PaymentMethod;
  utr_reference: string | null;
  screenshot_path: string | null;
  submitted_amount: number;
  status: PaymentStatus;
  rejection_reason: string | null;
  verified_by: string | null;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderStatusHistory {
  id: string;
  order_id: string;
  actor_id: string | null;
  actor_role: "customer" | "admin" | "system";
  action: string;
  from_order_status: string | null;
  to_order_status: string | null;
  from_payment_status: string | null;
  to_payment_status: string | null;
  note: string | null;
  created_at: string;
}

export interface Order {
  id: string;
  order_number: string;
  user_id: string;
  idempotency_key: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  shipping_address_line1: string;
  shipping_address_line2: string;
  shipping_city: string;
  shipping_state: string;
  shipping_postal_code: string;
  order_notes: string;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  order_status: OrderStatus;
  subtotal_amount: number;
  coupon_code?: string | null;
  discount_amount?: number;
  shipping_amount: number;
  total_amount: number;
  currency: string;
  rejection_reason: string | null;
  stock_restored: boolean;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
  payment_submission?: PaymentSubmission | null;
  status_history?: OrderStatusHistory[];
}

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  price: number;
  salePrice: number | null;
  imageUrl: string | null;
  quantity: number;
  maxStock: number;
}

export interface Coupon {
  id: string;
  code: string;
  description: string;
  discount_percent: number;
  product_id: string | null;
  product_name?: string | null;
  min_order_amount: number;
  new_users_only: boolean;
  max_uses: number | null;
  used_count: number;
  expires_at: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export type SupportQueryStatus = "open" | "in_progress" | "resolved";

export interface SupportQuery {
  id: string;
  user_id: string | null;
  name: string;
  email: string | null;
  phone: string | null;
  subject: string;
  message: string;
  status: SupportQueryStatus;
  admin_note: string | null;
  created_at: string;
  updated_at: string;
}

