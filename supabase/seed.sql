-- ============================================================================
-- Initial Development Seed Data (Grocery Storefront Catalog)
-- Run after 0001_initial_schema.sql
-- ============================================================================

insert into public.store_settings (
  id,
  store_name,
  store_tagline,
  logo_url,
  hero_title,
  hero_subtitle,
  hero_cta_text,
  hero_cta_href,
  hero_image_url,
  promo_title,
  promo_description,
  
  promo_cta_text,
  promo_cta_href,
  contact_email,
  contact_phone,
  store_address,
  upi_id,
  upi_payee_name,
  upi_qr_url,
  shipping_charge,
  free_shipping_threshold,
  cod_enabled,
  cod_default_order_status
) values (
  1,
  'PVN Mart',
  'Your one-stop destination for premium groceries, everyday essentials & gourmet foods.',
  '/app-logo.jpeg',
  'Good groceries. Better living.',
  'Handpicked everyday essentials & gourmet foods, delivered fresh to your doorstep.',
  'Shop Fresh Groceries',
  '/products',
  '/images/hero-produce.jpg',
  'More Choices, Better Deals — Free delivery above ₹999',
  'Genuine products, best prices, and trusted service with same-day packing on grocery orders.',
  'Shop Pantry Staples',
  '/products',
  'support@pvnmart.example',
  '+91 98200 11223',
  'Turakapeta, L.N. Peta Mandal, Srikakulam District, Andhra Pradesh 532458',
  'pvnmart@okaxis',
  'PVN Mart',
  '/payment-QR.jpeg',
  49.00,
  999.00,
  true,
  'confirmed'
) on conflict (id) do update set
  store_name = excluded.store_name,
  store_tagline = excluded.store_tagline,
  logo_url = excluded.logo_url,
  hero_title = excluded.hero_title,
  hero_subtitle = excluded.hero_subtitle,
  hero_cta_text = excluded.hero_cta_text,
  hero_cta_href = excluded.hero_cta_href,
  hero_image_url = excluded.hero_image_url,
  promo_title = excluded.promo_title,
  promo_description = excluded.promo_description,
  promo_cta_text = excluded.promo_cta_text,
  promo_cta_href = excluded.promo_cta_href,
  contact_email = excluded.contact_email,
  contact_phone = excluded.contact_phone,
  store_address = excluded.store_address,
  upi_id = excluded.upi_id,
  upi_payee_name = excluded.upi_payee_name,
  upi_qr_url = excluded.upi_qr_url,
  shipping_charge = excluded.shipping_charge,
  free_shipping_threshold = excluded.free_shipping_threshold,
  cod_enabled = excluded.cod_enabled,
  cod_default_order_status = excluded.cod_default_order_status;

-- Seed Grocery Categories
insert into public.categories (id, name, slug, description, image_url, sort_order, is_active) values
  ('11111111-1111-4111-8111-111111111101', 'Fresh Produce', 'fresh-produce', 'Seasonal fruits, crisp greens, avocados, and farm-picked vegetables.', 'https://images.unsplash.com/photo-1610348725531-843dff563e2c?auto=format&fit=crop&w=900&q=80', 1, true),
  ('11111111-1111-4111-8111-111111111102', 'Grains, Rice & Pulses', 'grains-pulses', 'Aged heirloom basmati, unpolished dals, and stone-milled flours.', 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=900&q=80', 2, true),
  ('11111111-1111-4111-8111-111111111103', 'Cold-Pressed Oils & Ghee', 'oils-ghee', 'Wood-pressed groundnut, coconut, mustard oils, and A2 bilona ghee.', 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=900&q=80', 3, true),
  ('11111111-1111-4111-8111-111111111104', 'Dairy, Eggs & Bakery', 'dairy-bakery', 'Country sourdough, free-range brown eggs, and cultured butter.', 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=900&q=80', 4, true),
  ('11111111-1111-4111-8111-111111111105', 'Spices & Raw Honey', 'spices-honey', 'Single-origin Malabar pepper, Lakadong turmeric, and wild forest honey.', 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=900&q=80', 5, true),
  ('11111111-1111-4111-8111-111111111106', 'Coffee, Tea & Dry Fruits', 'beverages-nuts', 'Single-estate Chikmagalur roast, whole cashews, and Mamra almonds.', 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?auto=format&fit=crop&w=900&q=80', 6, true)
on conflict (slug) do nothing;

-- Seed Grocery Products
insert into public.products (id, category_id, name, slug, short_description, description, price, sale_price, sku, stock, is_visible, is_featured, is_bestseller, is_archived) values
  ('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111103', 'A2 Gir Cow Cultured Bilona Ghee (500ml)', 'a2-gir-cow-bilona-ghee', 'Slow-churned from whole curd of grass-fed Gir cows · 500ml glass jar.', 'Prepared using the traditional bilona method by churning cultured A2 curd and simmering gently over a low flame.', 1150.00, 980.00, 'HP-OIL-01', 22, true, true, true, false),
  ('22222222-2222-4222-8222-222222222202', '11111111-1111-4111-8111-111111111101', 'Hass Avocados & Vine Tomatoes Box (1.2 kg)', 'hass-avocados-vine-tomatoes-box', '3 ripe-ready Hass avocados + 600g heirloom vine tomatoes.', 'Hand-sorted morning harvest packed in ventilated kraft trays for daily salads and breakfast.', 420.00, 360.00, 'HP-FRT-02', 16, true, true, true, false),
  ('22222222-2222-4222-8222-222222222203', '11111111-1111-4111-8111-111111111105', 'Wild Himalayan Multiflora Raw Honey (500g)', 'himalayan-multiflora-raw-honey', 'Unheated, unfiltered raw forest honey · NMR tested pure.', 'Harvested ethically from high-altitude Himalayan wildflowers without pasteurization.', 580.00, null, 'HP-SPC-03', 28, true, true, true, false),
  ('22222222-2222-4222-8222-222222222204', '11111111-1111-4111-8111-111111111102', '2-Year Aged Dehraduni Basmati Rice (2 kg)', 'aged-dehraduni-basmati-rice', 'Extra-long aromatic heritage grains · naturally aged 24 months.', 'Single-harvest basmati aged in breathable jute sacks for slender, non-sticky elongation.', 490.00, 440.00, 'HP-GRN-04', 35, true, true, false, false),
  ('22222222-2222-4222-8222-222222222205', '11111111-1111-4111-8111-111111111104', 'Country Multigrain Sourdough Loaf (550g)', 'country-multigrain-sourdough', '36-hour naturally fermented loaf with toasted flax & sesame.', 'Stone-baked every morning using organic whole-wheat flour, wild starter, and sea salt.', 260.00, null, 'HP-BKR-05', 11, true, false, true, false),
  ('22222222-2222-4222-8222-222222222206', '11111111-1111-4111-8111-111111111106', 'Chikmagalur Single-Estate Roast Coffee (250g)', 'chikmagalur-estate-roast-coffee', '100% shade-grown Arabica · notes of dark cocoa & toasted hazelnut.', 'Medium-dark roast washed Arabica sourced from 4,200ft elevation estates in Chikmagalur.', 460.00, 399.00, 'HP-BEV-06', 19, true, false, false, false),
  ('22222222-2222-4222-8222-222222222207', '11111111-1111-4111-8111-111111111103', 'Wood-Pressed Groundnut Cooking Oil (1 Litre)', 'wood-pressed-groundnut-oil', 'Kachi ghani cold-pressed Saurashtra peanuts · zero hexane.', 'Extracted slowly in traditional wooden chekku presses under 40°C.', 450.00, null, 'HP-OIL-07', 27, true, false, false, false),
  ('22222222-2222-4222-8222-222222222208', '11111111-1111-4111-8111-111111111101', 'Organic Baby Spinach & Crisp Greens Pack (500g)', 'organic-baby-spinach-greens', 'Hydro-washed tender spinach, kale, and salad leaves · ready to toss.', 'Grown without synthetic pesticides and harvested at dawn for crisp leaf integrity.', 165.00, null, 'HP-PRD-08', 4, true, false, false, false),
  ('22222222-2222-4222-8222-222222222209', '11111111-1111-4111-8111-111111111106', 'Kashmiri Mamra Almonds & W240 Cashews Combo (500g)', 'mamra-almonds-cashews-combo', '250g high-oil Mamra almonds + 250g whole Goan W240 cashews.', 'Naturally sweet, crunchy kernels packed in airtight glass jars.', 780.00, 695.00, 'HP-NUT-09', 15, true, false, false, false),
  ('22222222-2222-4222-8222-222222222210', '11111111-1111-4111-8111-111111111105', 'Lakadong High-Curcumin Turmeric Powder (200g)', 'lakadong-turmeric-powder', 'Single-origin Meghalaya turmeric (7%+ natural curcumin).', 'Sun-dried and stone-ground in small batches from West Jaintia Hills farms.', 240.00, null, 'HP-SPC-10', 40, true, false, false, false),
  ('22222222-2222-4222-8222-222222222211', '11111111-1111-4111-8111-111111111104', 'Pasture-Raised Brown Eggs (Pack of 12)', 'pasture-raised-brown-eggs', 'Free-range hens fed herbal greens & flax · rich golden yolks.', 'Laid by free-roaming hens on open pasture without antibiotics.', 220.00, null, 'HP-DRY-11', 20, true, false, false, false),
  ('22222222-2222-4222-8222-222222222212', '11111111-1111-4111-8111-111111111102', 'Unpolished Khapli Emmer Wheat Atta (5 kg)', 'khapli-emmer-wheat-atta', 'Low-GI ancient grain stone-milled whole wheat flour.', 'Chakki-ground at slow RPM from heirloom Khapli wheat.', 540.00, 495.00, 'HP-GRN-12', 0, true, false, false, false)
on conflict (slug) do nothing;

-- Seed Product Images
insert into public.product_images (product_id, image_url, alt_text, sort_order, is_primary) values
  ('22222222-2222-4222-8222-222222222201', 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=1000&q=80', 'A2 Gir Cow Cultured Bilona Ghee jar', 0, true),
  ('22222222-2222-4222-8222-222222222201', 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=1000&q=80', 'Golden clarified ghee and oils', 1, false),
  ('22222222-2222-4222-8222-222222222202', 'https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?auto=format&fit=crop&w=1000&q=80', 'Fresh Hass avocados', 0, true),
  ('22222222-2222-4222-8222-222222222202', 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=1000&q=80', 'Fresh vine tomatoes', 1, false),
  ('22222222-2222-4222-8222-222222222203', 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=1000&q=80', 'Wild Himalayan Multiflora Raw Honey glass jar', 0, true),
  ('22222222-2222-4222-8222-222222222204', 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=1000&q=80', 'Aged Basmati Rice grains', 0, true),
  ('22222222-2222-4222-8222-222222222205', 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=1000&q=80', 'Artisanal country sourdough loaf', 0, true),
  ('22222222-2222-4222-8222-222222222206', 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?auto=format&fit=crop&w=1000&q=80', 'Chikmagalur Arabica roasted coffee beans', 0, true),
  ('22222222-2222-4222-8222-222222222207', 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=1000&q=80', 'Wood-pressed groundnut oil bottle', 0, true),
  ('22222222-2222-4222-8222-222222222208', 'https://images.unsplash.com/photo-1576045057995-568f588f82fb?auto=format&fit=crop&w=1000&q=80', 'Fresh organic baby spinach leaves', 0, true),
  ('22222222-2222-4222-8222-222222222209', 'https://images.unsplash.com/photo-1508061253366-f7da158b6d46?auto=format&fit=crop&w=1000&q=80', 'Almonds and cashews dry fruit assortment', 0, true),
  ('22222222-2222-4222-8222-222222222210', 'https://images.unsplash.com/photo-1615485500704-8e990f9900f7?auto=format&fit=crop&w=1000&q=80', 'Lakadong golden turmeric powder', 0, true),
  ('22222222-2222-4222-8222-222222222211', 'https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?auto=format&fit=crop&w=1000&q=80', 'Pasture-raised brown eggs in carton', 0, true),
  ('22222222-2222-4222-8222-222222222212', 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=1000&q=80', 'Stone-milled Khapli wheat flour', 0, true)
on conflict do nothing;
