import { Check, Clock, XCircle } from "lucide-react";
import type { OrderStatus, PaymentMethod, PaymentStatus } from "@/types/database";

const PROGRESSION_STEPS: Array<{ key: OrderStatus; label: string }> = [
  { key: "confirmed", label: "Confirmed" },
  { key: "packed", label: "Packed" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
];

export function OrderTimeline({
  orderStatus,
  paymentMethod,
  paymentStatus,
}: {
  orderStatus: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
}) {
  if (orderStatus === "cancelled" || paymentStatus === "rejected") {
    return (
      <div className="rounded-md border border-red-200 bg-red-50 p-4 flex items-center gap-3 text-sm text-red-900">
        <XCircle className="h-5 w-5 text-red-700 shrink-0" />
        <div>
          <p className="font-semibold">
            {paymentStatus === "rejected"
              ? "Payment Rejected — Order Unconfirmed"
              : "Order Cancelled"}
          </p>
          <p className="text-xs text-red-800 mt-0.5">
            {paymentStatus === "rejected"
              ? "This order cannot be fulfilled because the submitted UPI payment could not be verified."
              : "This order has been cancelled."}
          </p>
        </div>
      </div>
    );
  }

  const initialLabel =
    paymentMethod === "upi" && paymentStatus === "pending_verification"
      ? "Awaiting UPI Verification"
      : orderStatus === "pending_processing"
      ? "Order Received (Pending Processing)"
      : "Order Placed";

  const steps: Array<{ key: string; label: string }> = [
    { key: "initial", label: initialLabel },
    ...PROGRESSION_STEPS,
  ];

  const orderIndexMap: Record<OrderStatus, number> = {
    pending_payment_verification: 0,
    pending_processing: 0,
    confirmed: 1,
    packed: 2,
    shipped: 3,
    delivered: 4,
    cancelled: 0,
  };

  const activeStep = orderIndexMap[orderStatus] ?? 0;

  return (
    <div className="rounded-md border border-hairline bg-surface p-5">
      <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
        {steps.map((step, idx) => {
          const completed = idx < activeStep || (idx === 4 && orderStatus === "delivered");
          const current = idx === activeStep && orderStatus !== "delivered";

          return (
            <div key={step.key} className="flex sm:flex-col items-center sm:items-start gap-3 sm:gap-2">
              <div
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-medium ${
                  completed
                    ? "bg-accent border-accent text-white"
                    : current
                    ? "bg-amber-50 border-amber-400 text-amber-800"
                    : "bg-canvas border-hairline text-ink-muted"
                }`}
              >
                {completed ? (
                  <Check className="h-3.5 w-3.5" />
                ) : current ? (
                  <Clock className="h-3.5 w-3.5" />
                ) : (
                  <span>{idx + 1}</span>
                )}
              </div>
              <p
                className={`text-xs leading-snug ${
                  completed || current
                    ? "font-semibold text-ink"
                    : "text-ink-muted"
                }`}
              >
                {step.label}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

