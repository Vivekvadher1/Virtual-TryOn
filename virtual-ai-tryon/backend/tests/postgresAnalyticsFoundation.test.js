const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const postgresRoot = path.join(__dirname, "../database/postgres");
const migrationPath = path.join(
  postgresRoot,
  "migrations/001_create_analytics_schema.sql",
);
const queriesPath = path.join(
  postgresRoot,
  "queries/revenue_and_product_analytics.sql",
);

test("analytics migration defines the four relational reporting tables", () => {
  const sql = fs.readFileSync(migrationPath, "utf8");

  for (const table of ["customers", "products", "orders", "order_items"]) {
    assert.match(
      sql,
      new RegExp(`CREATE TABLE IF NOT EXISTS analytics\\.${table}\\b`, "i"),
    );
  }
});

test("analytics schema keeps MongoDB source identifiers stable and unique", () => {
  const sql = fs.readFileSync(migrationPath, "utf8");

  assert.match(sql, /source_user_id TEXT NOT NULL UNIQUE/i);
  assert.match(sql, /source_product_id TEXT NOT NULL UNIQUE/i);
  assert.match(sql, /source_order_id TEXT NOT NULL UNIQUE/i);
  assert.match(sql, /UNIQUE \(source_order_id, source_line_key\)/i);
});

test("analytics schema enforces money, quantity, category, and status constraints", () => {
  const sql = fs.readFileSync(migrationPath, "utf8");

  assert.match(sql, /NUMERIC\(12, 2\)/i);
  assert.match(sql, /quantity INTEGER NOT NULL CHECK \(quantity > 0\)/i);
  assert.match(sql, /'Ethnic Wear'/);
  assert.match(sql, /'Cancelled'/);
});

test("analytics migration includes query-aligned indexes and transaction boundaries", () => {
  const sql = fs.readFileSync(migrationPath, "utf8");

  assert.match(sql, /\bBEGIN;/);
  assert.match(sql, /CREATE INDEX IF NOT EXISTS idx_analytics_orders_placed_at/i);
  assert.match(sql, /idx_analytics_orders_customer_placed_at/i);
  assert.match(sql, /idx_analytics_order_items_product_order/i);
  assert.match(sql, /COMMIT;\s*$/);
});

test("reporting examples cover joins, CTEs, and window functions", () => {
  const sql = fs.readFileSync(queriesPath, "utf8");

  assert.match(sql, /WITH monthly_revenue AS/i);
  assert.match(sql, /INNER JOIN analytics\.orders/i);
  assert.match(sql, /FROM analytics\.customers AS c\s+LEFT JOIN analytics\.orders/i);
  assert.match(sql, /LAG\(/i);
  assert.match(sql, /RANK\(\) OVER/i);
  assert.match(sql, /ROWS BETWEEN 6 PRECEDING AND CURRENT ROW/i);
});

test("reporting revenue examples exclude cancelled orders", () => {
  const sql = fs.readFileSync(queriesPath, "utf8");

  assert.match(sql, /WHERE status = 'Delivered'/i);
  assert.doesNotMatch(sql, /WHERE status\s*<>\s*'Cancelled'/i);
});
