import { describe, expect, it } from "vitest";
import {
  calculateOrderTotals,
  canTransitionOrderStatus,
  canTransitionPaymentStatus,
  validateOrderStock,
} from "@/lib/orders/state-machine";

describe("Server-side order total calculations", () => {
  it("uses salePrice when present and applies shipping below threshold", () => {
    const totals = calculateOrderTotals(
      [
        { price: 1000, salePrice: 800, quantity: 1 },
        { price: 250, salePrice: null, quantity: 2 },
      ],
      { shipping_charge: 99, free_shipping_threshold: 1499 }
    );

    expect(totals.subtotal).toBe(1300);
    expect(totals.shipping).toBe(99);
    expect(totals.total).toBe(1399);
  });

  it("applies complimentary shipping when subtotal meets threshold", () => {
    const totals = calculateOrderTotals(
      [{ price: 1500, salePrice: null, quantity: 1 }],
      { shipping_charge: 99, free_shipping_threshold: 1499 }
    );

    expect(totals.subtotal).toBe(1500);
    expect(totals.shipping).toBe(0);
    expect(totals.total).toBe(1500);
  });

  it("rejects non-integer or non-positive quantities", () => {
    expect(() =>
      calculateOrderTotals([{ price: 500, salePrice: null, quantity: 0 }], {
        shipping_charge: 99,
        free_shipping_threshold: 1499,
      })
    ).toThrow();
  });
});

describe("Stock availability validation", () => {
  it("throws INSUFFICIENT STOCK message when requested exceeds available", () => {
    expect(() =>
      validateOrderStock([
        {
          productId: "p1",
          name: "Ceramic Carafe",
          price: 1200,
          salePrice: null,
          quantity: 5,
          stock: 3,
          isVisible: true,
          isArchived: false,
        },
      ])
    ).toThrow(/Insufficient stock/);
  });

  it("throws when product is hidden or archived", () => {
    expect(() =>
      validateOrderStock([
        {
          productId: "p2",
          name: "Hidden Item",
          price: 500,
          salePrice: null,
          quantity: 1,
          stock: 10,
          isVisible: false,
          isArchived: false,
        },
      ])
    ).toThrow(/no longer available/);
  });
});

describe("Order and payment state machine transitions", () => {
  it("blocks UPI order fulfilment before payment is verified", () => {
    const res = canTransitionOrderStatus(
      "pending_payment_verification",
      "confirmed",
      "upi",
      "pending_verification"
    );
    expect(res.allowed).toBe(false);

    const rejectedRes = canTransitionOrderStatus(
      "pending_payment_verification",
      "confirmed",
      "upi",
      "rejected"
    );
    expect(rejectedRes.allowed).toBe(false);
  });

  it("allows UPI order confirmation once payment is verified", () => {
    const res = canTransitionOrderStatus(
      "pending_payment_verification",
      "confirmed",
      "upi",
      "verified"
    );
    expect(res.allowed).toBe(true);
  });

  it("allows valid COD fulfilment progression and blocks terminal backward moves", () => {
    expect(
      canTransitionOrderStatus("confirmed", "packed", "cod", "pending").allowed
    ).toBe(true);
    expect(
      canTransitionOrderStatus("packed", "shipped", "cod", "pending").allowed
    ).toBe(true);
    expect(
      canTransitionOrderStatus("shipped", "delivered", "cod", "pending").allowed
    ).toBe(true);
    expect(
      canTransitionOrderStatus("delivered", "cancelled", "cod", "verified")
        .allowed
    ).toBe(false);
    expect(
      canTransitionOrderStatus("cancelled", "confirmed", "cod", "pending")
        .allowed
    ).toBe(false);
  });

  it("prevents modifying verified or rejected payment statuses", () => {
    expect(canTransitionPaymentStatus("verified", "rejected").allowed).toBe(
      false
    );
    expect(canTransitionPaymentStatus("rejected", "verified").allowed).toBe(
      false
    );
    expect(
      canTransitionPaymentStatus("pending_verification", "verified").allowed
    ).toBe(true);
    expect(
      canTransitionPaymentStatus("pending_verification", "rejected").allowed
    ).toBe(true);
  });

  it("calculates store-wide and product-specific coupon percentage discounts cleanly", () => {
    const storeWide = calculateOrderTotals(
      [
        { productId: "p1", price: 1000, salePrice: null, quantity: 1 },
        { productId: "p2", price: 500, salePrice: 400, quantity: 1 },
      ],
      { shipping_charge: 49, free_shipping_threshold: 999 },
      { discountPercent: 10, productId: null }
    );
    expect(storeWide.subtotal).toBe(1400);
    expect(storeWide.discount).toBe(140);
    expect(storeWide.shipping).toBe(0);
    expect(storeWide.total).toBe(1260);

    const productOnly = calculateOrderTotals(
      [
        { productId: "p1", price: 1000, salePrice: null, quantity: 1 },
        { productId: "p2", price: 500, salePrice: 400, quantity: 1 },
      ],
      { shipping_charge: 49, free_shipping_threshold: 999 },
      { discountPercent: 20, productId: "p2" }
    );
    expect(productOnly.subtotal).toBe(1400);
    expect(productOnly.discount).toBe(80);
    expect(productOnly.shipping).toBe(0);
    expect(productOnly.total).toBe(1320);
  });
});

