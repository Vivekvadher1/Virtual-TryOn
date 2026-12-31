-- PostgreSQL analytics foundation.
-- MongoDB remains the operational source of truth. These tables hold
-- reporting-friendly snapshots keyed by the source MongoDB document IDs.

BEGIN;

CREATE SCHEMA IF NOT EXISTS analytics;

CREATE TABLE IF NOT EXISTS analytics.customers (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  source_user_id TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL,
  full_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  source_updated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS analytics.products (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  source_product_id TEXT NOT NULL UNIQUE,
  product_name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (
    category IN ('Tops', 'Bottoms', 'Dresses', 'Outerwear', 'Ethnic Wear')
  ),
  gender TEXT CHECK (gender IS NULL OR gender IN ('Unisex', 'Men', 'Women')),
  current_price NUMERIC(12, 2) NOT NULL CHECK (current_price >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  source_updated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS analytics.orders (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  source_order_id TEXT NOT NULL UNIQUE,
  source_user_id TEXT NOT NULL,
  customer_id BIGINT REFERENCES analytics.customers(id) ON DELETE SET NULL,
  order_number TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL CHECK (
    status IN ('Placed', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled')
  ),
  subtotal NUMERIC(12, 2) NOT NULL CHECK (subtotal >= 0),
  delivery_fee NUMERIC(12, 2) NOT NULL CHECK (delivery_fee >= 0),
  total_amount NUMERIC(12, 2) NOT NULL CHECK (total_amount >= 0),
  placed_at TIMESTAMPTZ NOT NULL,
  source_updated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS analytics.order_items (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  source_order_id TEXT NOT NULL,
  source_line_key TEXT NOT NULL,
  order_id BIGINT NOT NULL REFERENCES analytics.orders(id) ON DELETE CASCADE,
  product_id BIGINT REFERENCES analytics.products(id) ON DELETE SET NULL,
  source_product_id TEXT,
  product_name_snapshot TEXT NOT NULL,
  category_snapshot TEXT,
  selected_color TEXT,
  selected_size TEXT,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(12, 2) NOT NULL CHECK (unit_price >= 0),
  UNIQUE (source_order_id, source_line_key)
);

-- Indexes support the access patterns used by the reporting queries.
CREATE INDEX IF NOT EXISTS idx_analytics_orders_placed_at
  ON analytics.orders (placed_at DESC);

CREATE INDEX IF NOT EXISTS idx_analytics_orders_status_placed_at
  ON analytics.orders (status, placed_at DESC);

CREATE INDEX IF NOT EXISTS idx_analytics_orders_customer_placed_at
  ON analytics.orders (customer_id, placed_at DESC);

CREATE INDEX IF NOT EXISTS idx_analytics_order_items_order
  ON analytics.order_items (order_id);

CREATE INDEX IF NOT EXISTS idx_analytics_order_items_product_order
  ON analytics.order_items (product_id, order_id);

CREATE INDEX IF NOT EXISTS idx_analytics_products_category_active
  ON analytics.products (category, is_active);

COMMIT;
