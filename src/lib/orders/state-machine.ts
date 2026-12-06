import type {
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  StoreSettings,
} from "@/types/database";

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending_payment_verification: "Pending Payment Verification",
  pending_processing: "Pending Processing",
  confirmed: "Confirmed",
  packed: "Packed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: "Pending (COD)",
  pending_verification: "Pending Verification",
  verified: "Verified",
  rejected: "Rejected",
};

export const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending_payment_verification: ["confirmed", "cancelled"],
  pending_processing: ["confirmed", "packed", "cancelled"],
  confirmed: ["packed", "shipped", "cancelled"],
  packed: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

export const ALLOWED_PAYMENT_TRANSITIONS: Record<PaymentStatus, PaymentStatus[]> = {
  pending: ["verified", "rejected"],
  pending_verification: ["verified", "rejected"],
  verified: [],
  rejected: [],
};

export function canTransitionOrderStatus(
  fromStatus: OrderStatus,
  toStatus: OrderStatus,
  paymentMethod: PaymentMethod,
  paymentStatus: PaymentStatus
): { allowed: boolean; reason?: string } {
  if (fromStatus === toStatus) {
    return { allowed: true };
  }

  const validTargets = ALLOWED_ORDER_TRANSITIONS[fromStatus] ?? [];
  if (!validTargets.includes(toStatus)) {
    return {
      allowed: false,
      reason: `Cannot transition order status from ${fromStatus} to ${toStatus}.`,
    };
  }

  if (
    paymentMethod === "upi" &&
    ["confirmed", "packed", "shipped", "delivered"].includes(toStatus) &&
    paymentStatus !== "verified"
  ) {
    return {
      allowed: false,
      reason: "UPI orders cannot be confirmed or fulfilled before payment verification.",
    };
  }

  return { allowed: true };
}

export function canTransitionPaymentStatus(
  fromStatus: PaymentStatus,
  toStatus: PaymentStatus
): { allowed: boolean; reason?: string } {
  if (fromStatus === toStatus) {
    return { allowed: true };
  }
  const validTargets = ALLOWED_PAYMENT_TRANSITIONS[fromStatus] ?? [];
  if (!validTargets.includes(toStatus)) {
    return {
      allowed: false,
      reason: `Cannot transition payment status from ${fromStatus} to ${toStatus}.`,
    };
  }
  return { allowed: true };
}

export interface OrderPricingLine {
  productId: string;
  name: string;
  price: number;
  salePrice: number | null;
  quantity: number;
  stock: number;
  isVisible: boolean;
  isArchived: boolean;
}

export interface CalculatedOrderTotals {
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
}

export interface CouponApplicationInput {
  discountPercent: number;
  productId?: string | null;
}

export function calculateOrderTotals(
  lines: Array<{
    productId?: string;
    price: number;
    salePrice: number | null;
    quantity: number;
  }>,
  settings: Pick<StoreSettings, "shipping_charge" | "free_shipping_threshold">,
  coupon?: CouponApplicationInput | null
): CalculatedOrderTotals {
  let subtotal = 0;
  let eligibleSubtotal = 0;

  for (const line of lines) {
    if (!Number.isInteger(line.quantity) || line.quantity <= 0) {
      throw new Error("Item quantity must be a positive integer.");
    }
    const unitPrice = line.salePrice !== null ? line.salePrice : line.price;
    if (unitPrice < 0) {
      throw new Error("Unit price cannot be negative.");
    }
    const lineTotal = unitPrice * line.quantity;
    subtotal += lineTotal;

    if (coupon) {
      if (!coupon.productId || coupon.productId === line.productId) {
        eligibleSubtotal += lineTotal;
      }
    }
  }

  const roundedSubtotal = Math.round(subtotal * 100) / 100;
  let discount = 0;
  if (coupon && coupon.discountPercent > 0 && eligibleSubtotal > 0) {
    discount =
      Math.round(
        Math.min(roundedSubtotal, (eligibleSubtotal * coupon.discountPercent) / 100) *
          100
      ) / 100;
  }

  const qualifiesForFreeShipping =
    settings.free_shipping_threshold > 0 &&
    roundedSubtotal >= settings.free_shipping_threshold;

  const shipping = qualifiesForFreeShipping ? 0 : Number(settings.shipping_charge);
  const total = Math.round((Math.max(0, roundedSubtotal - discount) + shipping) * 100) / 100;

  return {
    subtotal: roundedSubtotal,
    discount,
    shipping,
    total,
  };
}

export function validateOrderStock(lines: OrderPricingLine[]): void {
  if (lines.length === 0) {
    throw new Error("Order must include at least one item.");
  }

  for (const line of lines) {
    if (!line.isVisible || line.isArchived) {
      throw new Error(`Product "${line.name}" is no longer available.`);
    }
    if (!Number.isInteger(line.quantity) || line.quantity <= 0) {
      throw new Error(`Invalid quantity for "${line.name}".`);
    }
    if (line.stock < line.quantity) {
      throw new Error(
        `Insufficient stock for "${line.name}" (available: ${line.stock}, requested: ${line.quantity}).`
      );
    }
  }
}

