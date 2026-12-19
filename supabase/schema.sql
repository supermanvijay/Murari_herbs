-- Murari Essentials — Supabase PostgreSQL Schema & Security Policies
-- Run this once in Supabase Dashboard -> SQL Editor -> New Query

-- 1. Users (admin/customer role tracking)
CREATE TABLE IF NOT EXISTS public.users (
  id SERIAL PRIMARY KEY,
  uid TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'customer',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Store Settings (singleton row id = 'default')
CREATE TABLE IF NOT EXISTS public.store_settings (
  id TEXT PRIMARY KEY,
  store_name TEXT NOT NULL,
  tagline TEXT NOT NULL,
  banner_title TEXT NOT NULL,
  address TEXT NOT NULL,
  phones TEXT NOT NULL,
  email TEXT NOT NULL,
  hours TEXT NOT NULL,
  official_portal TEXT NOT NULL,
  free_shipping_threshold INTEGER NOT NULL DEFAULT 999,
  standard_shipping_fee INTEGER NOT NULL DEFAULT 60,
  about_intro TEXT NOT NULL,
  shpl_story_1 TEXT NOT NULL,
  shpl_story_2 TEXT NOT NULL,
  shpl_founded TEXT NOT NULL,
  shpl_standards TEXT NOT NULL,
  admin_emails JSONB NOT NULL DEFAULT '[]'::jsonb,
  promo_codes JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Products Catalog
CREATE TABLE IF NOT EXISTS public.products (
  id TEXT PRIMARY KEY,
  sl_no INTEGER NOT NULL,
  sku TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  category_id TEXT NOT NULL,
  category_label TEXT NOT NULL,
  sub_category TEXT NOT NULL,
  offer TEXT NOT NULL DEFAULT 'Single',
  pack_size TEXT NOT NULL DEFAULT '1pc',
  price INTEGER NOT NULL,
  bv INTEGER NOT NULL DEFAULT 0,
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  in_stock BOOLEAN NOT NULL DEFAULT TRUE,
  image TEXT NOT NULL,
  image_alt TEXT NOT NULL,
  short_description TEXT NOT NULL,
  details TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Campaigns (Recent Posts & Highlights)
CREATE TABLE IF NOT EXISTS public.campaigns (
  id TEXT PRIMARY KEY,
  ribbon TEXT NOT NULL,
  offer_tag TEXT NOT NULL,
  title TEXT NOT NULL,
  tagline TEXT NOT NULL,
  date TEXT NOT NULL,
  cta_label TEXT NOT NULL,
  image TEXT NOT NULL,
  image_alt TEXT NOT NULL,
  category TEXT NOT NULL,
  search_keyword TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Customer Orders
CREATE TABLE IF NOT EXISTS public.orders (
  order_id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Order Confirmed',
  payment_method TEXT NOT NULL,
  promo_code TEXT NOT NULL DEFAULT '',
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  address_line TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  postal_code TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  totals JSONB NOT NULL DEFAULT '{}'::jsonb
);

-- Indexes for fast storefront & order lookup
CREATE INDEX IF NOT EXISTS idx_products_sl_no ON public.products (sl_no);
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products (category_id);
CREATE INDEX IF NOT EXISTS idx_campaigns_sort ON public.campaigns (sort_order);
CREATE INDEX IF NOT EXISTS idx_orders_phone ON public.orders (phone);

-- Safe Public View for Store Settings (excludes admin_emails)
CREATE OR REPLACE VIEW public.public_store_settings AS
SELECT
  id,
  store_name,
  tagline,
  banner_title,
  address,
  phones,
  email,
  hours,
  official_portal,
  free_shipping_threshold,
  standard_shipping_fee,
  about_intro,
  shpl_story_1,
  shpl_story_2,
  shpl_founded,
  shpl_standards,
  promo_codes,
  updated_at
FROM public.store_settings
WHERE id = 'default';

GRANT SELECT ON public.public_store_settings TO anon, authenticated;

-- Enable Row Level Security (RLS) on every table
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

-- Public read-only access for catalog products and campaigns
DROP POLICY IF EXISTS "Public read products" ON public.products;
CREATE POLICY "Public read products"
  ON public.products FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Public read campaigns" ON public.campaigns;
CREATE POLICY "Public read campaigns"
  ON public.campaigns FOR SELECT
  TO anon, authenticated
  USING (true);

-- Explicit deny-by-default note:
-- users, store_settings (raw with admin_emails), and orders have NO anon policies.
-- All writes and private reads go exclusively through the server API using SUPABASE_SECRET_KEY.

-- Enable Supabase Realtime on catalog & campaign tables for instant cross-device sync
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'products'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.products;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'campaigns'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.campaigns;
  END IF;
END $$;
