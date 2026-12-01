import type { OrderStatus, PaymentStatus } from "@/types/database";
import {
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
} from "@/lib/orders/state-machine";

type BadgeTone = "neutral" | "success" | "warning" | "danger" | "info";

const toneClasses: Record<BadgeTone, string> = {
  neutral: "bg-subtle text-ink-secondary border-hairline",
  success: "bg-emerald-50 text-emerald-800 border-emerald-200",
  warning: "bg-amber-50 text-amber-800 border-amber-200",
  danger: "bg-red-50 text-red-800 border-red-200",
  info: "bg-sky-50 text-sky-800 border-sky-200",
};

export function Badge({
  children,
  tone = "neutral",
  className = "",
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-sm text-xs font-medium border ${toneClasses[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const toneMap: Record<PaymentStatus, BadgeTone> = {
    pending: "neutral",
    pending_verification: "warning",
    verified: "success",
    rejected: "danger",
  };
  return <Badge tone={toneMap[status]}>{PAYMENT_STATUS_LABELS[status]}</Badge>;
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const toneMap: Record<OrderStatus, BadgeTone> = {
    pending_payment_verification: "warning",
    pending_processing: "info",
    confirmed: "success",
    packed: "info",
    shipped: "info",
    delivered: "success",
    cancelled: "danger",
  };
  return <Badge tone={toneMap[status]}>{ORDER_STATUS_LABELS[status]}</Badge>;
}

