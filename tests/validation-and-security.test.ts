import { describe, expect, it } from "vitest";
import fs from "fs";
import path from "path";
import {
  adminPaymentActionSchema,
  checkoutSchema,
  couponSchema,
  productSchema,
  supportQuerySchema,
} from "@/lib/validations/schemas";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

const VALID_PRODUCT_ID = "11111111-1111-4111-8111-111111111101";

const BASE_CHECKOUT = {
  idempotencyKey: "idem-12345678",
  customerName: "Aarav Sharma",
  customerPhone: "+91 9876543210",
  customerEmail: "aarav@example.com",
  addressLine1: "42 MG Road, Indiranagar",
  addressLine2: "",
  city: "Bengaluru",
  state: "Karnataka",
  postalCode: "560038",
  orderNotes: "",
  items: [{ productId: VALID_PRODUCT_ID, quantity: 2 }],
};

describe("Checkout validation (Manual UPI & COD)", () => {
  it("requires payment screenshot for Manual UPI and keeps UTR optional", () => {
    const missingScreenshot = checkoutSchema.safeParse({
      ...BASE_CHECKOUT,
      paymentMethod: "upi",
      screenshotPath: "",
    });
    expect(missingScreenshot.success).toBe(false);

    const validWithoutUtr = checkoutSchema.safeParse({
      ...BASE_CHECKOUT,
      paymentMethod: "upi",
      utrReference: "",
      screenshotPath: "user-uuid/proof-uuid.png",
    });
    expect(validWithoutUtr.success).toBe(true);

    const validWithUtr = checkoutSchema.safeParse({
      ...BASE_CHECKOUT,
      paymentMethod: "upi",
      utrReference: "432198765432",
      screenshotPath: "user-uuid/proof-uuid.png",
    });
    expect(validWithUtr.success).toBe(true);
  });

  it("allows Cash on Delivery without screenshot or UTR", () => {
    const validCod = checkoutSchema.safeParse({
      ...BASE_CHECKOUT,
      paymentMethod: "cod",
    });
    expect(validCod.success).toBe(true);
  });
});

describe("Admin payment verification validation", () => {
  it("requires mandatory reason when rejecting a payment", () => {
    const noReason = adminPaymentActionSchema.safeParse({
      action: "reject",
      reason: "",
    });
    expect(noReason.success).toBe(false);

    const validReject = adminPaymentActionSchema.safeParse({
      action: "reject",
      reason: "UTR not found in bank statement.",
    });
    expect(validReject.success).toBe(true);

    const validVerify = adminPaymentActionSchema.safeParse({
      action: "verify",
    });
    expect(validVerify.success).toBe(true);
  });
});

describe("Product validation", () => {
  it("blocks salePrice greater than regular price", () => {
    const bad = productSchema.safeParse({
      name: "Test Product",
      slug: "test-product",
      price: 1000,
      salePrice: 1200,
      stock: 5,
    });
    expect(bad.success).toBe(false);
  });
});

describe("Customer help query validation", () => {
  it("requires either email or phone along with name and message", () => {
    const missingContact = supportQuerySchema.safeParse({
      name: "Ananya",
      email: "",
      phone: "",
      subject: "Order Status",
      message: "When will my order be packed?",
    });
    expect(missingContact.success).toBe(false);

    const validWithPhone = supportQuerySchema.safeParse({
      name: "Ananya",
      email: "",
      phone: "+91 9876543210",
      subject: "Delivery & Shipping",
      message: "Do you deliver to Mysuru pin codes?",
    });
    expect(validWithPhone.success).toBe(true);
  });
});

describe("Security boundaries", () => {
  it("blocks createAdminSupabaseClient from running in browser context", () => {
    const originalWindow = (globalThis as { window?: unknown }).window;
    (globalThis as { window?: unknown }).window = {};
    try {
      expect(() => createAdminSupabaseClient()).toThrow(/SECURITY VIOLATION/);
    } finally {
      if (originalWindow === undefined) {
        delete (globalThis as { window?: unknown }).window;
      } else {
        (globalThis as { window?: unknown }).window = originalWindow;
      }
    }
  });

  it("ensures SUPABASE_SERVICE_ROLE_KEY and admin client are never referenced in client components", () => {
    const srcRoot = path.resolve(__dirname, "../src");
    const violations: string[] = [];

    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walk(full);
        } else if (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) {
          const content = fs.readFileSync(full, "utf8");
          const isClient =
            content.startsWith('"use client"') ||
            content.startsWith("'use client'");
          if (
            isClient &&
            (content.includes("SUPABASE_SERVICE_ROLE_KEY") ||
              content.includes("supabase/admin"))
          ) {
            violations.push(full);
          }
        }
      }
    };

    walk(srcRoot);
    expect(violations).toEqual([]);
  });
});

describe("Coupon validation", () => {
  it("normalizes uppercase codes and rejects invalid percentage bounds", () => {
    const invalidPct = couponSchema.safeParse({
      code: "bad99",
      discountPercent: 95,
      maxUses: null,
    });
    expect(invalidPct.success).toBe(false);

    const validProductCoupon = couponSchema.safeParse({
      code: "biyyam15",
      discountPercent: 15,
      productId: VALID_PRODUCT_ID,
      newUsersOnly: true,
      maxUses: 100,
    });
    expect(validProductCoupon.success).toBe(true);
    if (validProductCoupon.success) {
      expect(validProductCoupon.data.code).toBe("BIYYAM15");
      expect(validProductCoupon.data.newUsersOnly).toBe(true);
    }
  });
});
