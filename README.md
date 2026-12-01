# Single-Vendor E-Commerce Platform

A production-minded, configurable single-vendor e-commerce platform built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and **Supabase** (PostgreSQL, Auth, Storage, and Row Level Security).

## Key Features

### Customer Storefront
- **Editorial Storefront**: Configurable branding, logo, hero banner, featured categories, featured/latest/best-selling products, promotional banner, newsletter signup, and store policies.
- **Product Catalog & Detail**: Category filtering, keyword search, price/newest sorting, pagination, multi-image product gallery, live stock availability, and related products.
- **Persistent Cart**: `localStorage`-backed shopping bag with stock-capped quantity controls and server-verified pricing.
- **Checkout (Manual UPI & COD)**:
  - **Manual UPI**: Configurable Merchant UPI ID & QR code (custom image or generated dynamic UPI QR), GPay/PhonePe/Paytm instructions, private screenshot upload (configurable formats & size limit), mandatory UTR/reference entry, and `pending_payment_verification` submission confirmation.
  - **Cash on Delivery**: Configurable availability and default order status (`confirmed` or `pending_processing`).
- **Customer Account & Order Tracking**: Registration, sign-in, profile management, saved delivery addresses, order history, visual progression timeline, and transparent rejection reasons if a UPI payment is rejected.

### Separate Admin Dashboard (`/admin`)
- **Overview**: Total orders, verified revenue, pending UPI verification count, confirmed orders, pending fulfilment, low-stock alerts, and recent orders.
- **Dedicated Manual UPI Payment Verification (`/admin/verifications`)**: Short-lived (60s) signed URLs to inspect private payment screenshots, confirmation dialogs before status changes, Verify & Confirm vs Reject with mandatory customer-visible reason, and full admin audit logging. Never auto-verifies payments.
- **Order Management**: Search by Order ID/customer/phone, filter by date, payment method, payment status, and order status, enforce valid state transitions, and inspect full audit history.
- **Product & Category Management**: Multi-image uploads to `product-media`, pricing & sale pricing, inventory/stock tracking, visibility/featured/bestseller toggles, archive/delete, and safe category deletion checks.
- **Business Settings**: Configure store name, logo, contact info, UPI ID & QR image, shipping charges, free-shipping threshold, COD settings, proof format/size limits, and legal policies.

---

## Folder Structure

```text
src/
├── app/
│   ├── (store)/              # Customer storefront routes
│   ├── admin/                # Separate admin login & protected dashboard
│   ├── api/                  # Validated API routes (checkout, uploads, admin ops)
│   └── auth/                 # Supabase Auth callback
├── components/
│   ├── store/                # Header, Footer, Cart, Checkout, OrderTimeline
│   ├── admin/                # AdminShell, VerificationQueue, ProductForm, SettingsForm
│   └── ui/                   # Reusable Button, Badge, Modal, Skeleton, EmptyState
├── lib/
│   ├── auth/                 # Server-side requireCustomer & requireAdmin guards
│   ├── data/                 # Storefront & Admin Supabase queries
│   ├── orders/               # State machine & server pricing helpers
│   ├── supabase/             # Browser, Server SSR, and server-only Admin clients
│   └── validations/          # Zod schemas
├── proxy.ts                  # Next.js 16 session refresh & optimistic route guards
└── types/                    # Strict TypeScript database models
supabase/
├── migrations/0001_initial_schema.sql
└── seed.sql
tests/                        # Vitest unit & security tests
```

---

## Setup Instructions

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Supabase
1. Create a new Supabase project.
2. In the **Supabase SQL Editor**, run:
   - `supabase/migrations/0001_initial_schema.sql` (creates tables, triggers, atomic RPCs, RLS policies, and `product-media` / `payment-proofs` storage buckets)
   - `supabase/seed.sql` (optional initial seed categories, products, and configurable store defaults)
3. **Create your first Admin user**:
   - Register a user via `/register` or Supabase Auth Dashboard.
   - Copy that user's UUID from **Authentication → Users** and insert them into `public.admin_users`:
     ```sql
     insert into public.admin_users (user_id, role, full_name, is_active)
     values ('YOUR-USER-UUID-HERE', 'super_admin', 'Store Owner', true);
     ```

### 3. Environment Variables
Copy `.env.example` to `.env.local` and fill in your Supabase credentials:
```bash
cp .env.example .env.local
```
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server-only; never expose in client code)
- `NEXT_PUBLIC_SITE_URL`

### 4. Run Locally & Test
```bash
npm run dev
npm run test
npm run typecheck
npm run lint
npm run build
```

---

## Deploying to Vercel
1. Push the repository to GitHub/GitLab/Bitbucket.
2. Import the project in **Vercel**.
3. Add all environment variables from `.env.example` in **Vercel Project Settings → Environment Variables** (setting `NEXT_PUBLIC_SITE_URL` to your production URL).
4. In Supabase **Authentication → URL Configuration**, add your Vercel domain and `https://your-domain.vercel.app/auth/callback` to Redirect URLs.
5. Deploy.
