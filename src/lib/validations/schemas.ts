import { z } from "zod";

export const checkoutItemSchema = z.object({
  productId: z.string().uuid("Invalid product identifier"),
  quantity: z.number().int().min(1, "Quantity must be at least 1").max(99),
});

export const checkoutSchema = z
  .object({
    idempotencyKey: z.string().min(8, "Missing idempotency key").max(128),
    customerName: z.string().trim().min(2, "Full name is required").max(120),
    customerPhone: z
      .string()
      .trim()
      .regex(/^[0-9+\-\s()]{8,20}$/, "Enter a valid phone number"),
    customerEmail: z
      .string()
      .trim()
      .email("Enter a valid email address")
      .optional()
      .or(z.literal("")),
    addressLine1: z.string().trim().min(5, "Street address is required").max(250),
    addressLine2: z.string().trim().max(250).optional().or(z.literal("")),
    city: z.string().trim().min(2, "City is required").max(100),
    state: z.string().trim().min(2, "State is required").max(100),
    postalCode: z
      .string()
      .trim()
      .regex(/^[0-9A-Za-z\-\s]{4,12}$/, "Enter a valid postal code"),
    orderNotes: z.string().trim().max(500).optional().or(z.literal("")),
    paymentMethod: z.enum(["upi", "cod"]),
    utrReference: z.string().trim().max(80).optional().or(z.literal("")),
    screenshotPath: z.string().trim().max(500).optional().or(z.literal("")),
    couponCode: z.string().trim().max(40).optional().or(z.literal("")),
    items: z.array(checkoutItemSchema).min(1, "Your cart is empty"),
  })
  .superRefine((data, ctx) => {
    if (data.paymentMethod === "upi") {
      if (!data.screenshotPath || data.screenshotPath.trim().length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["screenshotPath"],
          message: "Upload your UPI payment screenshot before placing the order.",
        });
      }
    }
  });

export type CheckoutInput = z.infer<typeof checkoutSchema>;

export const addressSchema = z.object({
  label: z.string().trim().min(1, "Label is required").max(40),
  recipientName: z.string().trim().min(2, "Recipient name is required").max(120),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s()]{8,20}$/, "Enter a valid phone number"),
  addressLine1: z.string().trim().min(5, "Address line 1 is required").max(250),
  addressLine2: z.string().trim().max(250).optional().or(z.literal("")),
  city: z.string().trim().min(2, "City is required").max(100),
  state: z.string().trim().min(2, "State is required").max(100),
  postalCode: z
    .string()
    .trim()
    .regex(/^[0-9A-Za-z\-\s]{4,12}$/, "Enter a valid postal code"),
  isDefault: z.boolean().default(false),
});

export const adminPaymentActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("verify"),
    note: z.string().trim().max(500).optional(),
  }),
  z.object({
    action: z.literal("reject"),
    reason: z
      .string()
      .trim()
      .min(3, "A rejection reason of at least 3 characters is mandatory.")
      .max(500),
  }),
]);

export const adminOrderStatusSchema = z.object({
  orderStatus: z.enum([
    "pending_payment_verification",
    "pending_processing",
    "confirmed",
    "packed",
    "shipped",
    "delivered",
    "cancelled",
  ]),
  markCodPaid: z.boolean().optional(),
  note: z.string().trim().max(500).optional(),
});

export const productSchema = z
  .object({
    name: z.string().trim().min(2, "Product name is required").max(180),
    slug: z.string().trim().min(2, "Slug is required").max(180),
    teluguName: z.string().trim().max(180).optional().default(""),
    searchKeywords: z.string().trim().max(400).optional().default(""),
    categoryId: z.string().uuid().nullable().optional(),
    shortDescription: z.string().trim().max(300).default(""),
    description: z.string().trim().max(5000).default(""),
    price: z.coerce.number().min(0, "Price must be >= 0"),
    salePrice: z.preprocess(
      (val) => (val === "" || val === null || val === undefined ? null : Number(val)),
      z.number().min(0, "Sale price must be >= 0").nullable()
    ),
    sku: z.string().trim().max(64).nullable().optional(),
    stock: z.coerce.number().int().min(0, "Stock must be >= 0"),
    lowStockThreshold: z.coerce.number().int().min(0).default(5),
    isVisible: z.boolean().default(true),
    isFeatured: z.boolean().default(false),
    isBestseller: z.boolean().default(false),
    isArchived: z.boolean().default(false),
    images: z
      .array(
        z.object({
          imageUrl: z.string().min(1),
          altText: z.string().max(200).default(""),
          isPrimary: z.boolean().default(false),
        })
      )
      .max(4, "Maximum 4 images allowed per product.")
      .default([]),
  })
  .superRefine((data, ctx) => {
    if (data.salePrice !== null && data.salePrice > data.price) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["salePrice"],
        message: "Sale price cannot exceed regular price.",
      });
    }
  });

export const categorySchema = z.object({
  name: z.string().trim().min(2, "Category name is required").max(120),
  slug: z.string().trim().min(2, "Slug is required").max(120),
  description: z.string().trim().max(500).default(""),
  imageUrl: z.string().trim().nullable().optional(),
  sortOrder: z.coerce.number().int().default(0),
  isActive: z.boolean().default(true),
});

export const storeSettingsSchema = z.object({
  storeName: z.string().trim().min(2, "Store name is required").max(120),
  storeTagline: z.string().trim().max(240).default(""),
  logoUrl: z.string().trim().nullable().optional(),
  heroTitle: z.string().trim().min(2).max(200),
  heroSubtitle: z.string().trim().max(400).default(""),
  heroCtaText: z.string().trim().min(1).max(60),
  heroCtaHref: z.string().trim().min(1).max(200),
  heroImageUrl: z.string().trim().nullable().optional(),
  promoTitle: z.string().trim().max(200).default(""),
  promoDescription: z.string().trim().max(400).default(""),
  promoCtaText: z.string().trim().max(60).default("Shop Now"),
  promoCtaHref: z.string().trim().max(200).default("/products"),
  contactEmail: z.string().trim().email("Valid contact email required"),
  contactPhone: z.string().trim().min(5, "Contact phone required").max(30),
  supportHours: z.string().trim().max(120).default(""),
  storeAddress: z.string().trim().min(5, "Store address required").max(300),
  upiId: z.string().trim().min(3, "UPI ID is required").max(120),
  upiPayeeName: z.string().trim().min(2, "UPI payee name is required").max(120),
  upiQrUrl: z.string().trim().nullable().optional(),
  shippingCharge: z.coerce.number().min(0),
  freeShippingThreshold: z.coerce.number().min(0),
  codEnabled: z.boolean(),
  codDefaultOrderStatus: z.enum(["confirmed", "pending_processing"]),
  allowedProofFormats: z
    .array(z.string().min(1))
    .min(1, "Select at least one accepted image format"),
  maxProofSizeMb: z.coerce.number().int().min(1).max(20),
  newsletterEnabled: z.boolean(),
  offerBannerEnabled: z.boolean().optional().default(true),
  offerBannerBadge: z.string().trim().max(60).optional().default("New User Offer"),
  offerBannerTitle: z.string().trim().max(200).optional().default(""),
  offerBannerSubtitle: z.string().trim().max(400).optional().default(""),
  offerBannerCode: z.string().trim().max(40).optional().default(""),
  offerBannerCtaText: z.string().trim().max(60).optional().default("Shop & Apply Offer"),
  offerBannerCtaHref: z.string().trim().max(200).optional().default("/products"),
  policiesShipping: z.string().trim().min(10),
  policiesReturns: z.string().trim().min(10),
  policiesPrivacy: z.string().trim().min(10),
  policiesTerms: z.string().trim().min(10),
});

export const supportQuerySchema = z
  .object({
    name: z.string().trim().min(2, "Please enter your name").max(120),
    email: z
      .string()
      .trim()
      .email("Enter a valid email address")
      .optional()
      .or(z.literal("")),
    phone: z
      .string()
      .trim()
      .regex(/^[0-9+\-\s()]{8,20}$/, "Enter a valid phone number")
      .optional()
      .or(z.literal("")),
    subject: z.string().trim().min(2, "Select or enter a topic").max(120),
    message: z
      .string()
      .trim()
      .min(5, "Please describe your question (at least 5 characters)")
      .max(1500),
  })
  .superRefine((data, ctx) => {
    if (!data.email?.trim() && !data.phone?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["email"],
        message: "Provide an email address or phone number so we can reply.",
      });
    }
  });

export const adminSupportUpdateSchema = z.object({
  status: z.enum(["open", "in_progress", "resolved"]),
  adminNote: z.string().trim().max(1000).nullable().optional(),
});

export const couponSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(2, "Coupon code must be at least 2 characters")
    .max(32)
    .regex(/^[A-Z0-9_-]+$/, "Use letters, numbers, dashes, or underscores only"),
  description: z.string().trim().max(240).optional().default(""),
  discountPercent: z.coerce
    .number()
    .min(1, "Discount must be at least 1%")
    .max(90, "Maximum discount is 90%"),
  productId: z.string().uuid().nullable().optional(),
  minOrderAmount: z.coerce.number().min(0).optional().default(0),
  newUsersOnly: z.boolean().optional().default(false),
  maxUses: z.preprocess(
    (val) => (val === "" || val === null || val === undefined ? null : Number(val)),
    z.number().int().min(1).nullable()
  ),
  expiresAt: z.string().trim().nullable().optional(),
  isActive: z.boolean().optional().default(true),
});

export const couponValidateSchema = z.object({
  code: z.string().trim().min(2, "Enter a coupon code").max(40),
  items: z.array(checkoutItemSchema).min(1, "Add items before applying a coupon"),
});

