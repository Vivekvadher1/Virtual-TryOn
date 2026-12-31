-- Query 1: Revenue by month.
-- CTE first aggregates valid completed sales; the outer query adds a
-- month-over-month comparison with LAG (window function).
WITH monthly_revenue AS (
  SELECT
    DATE_TRUNC('month', placed_at) AS revenue_month,
    COUNT(*) AS delivered_orders,
    SUM(total_amount) AS gross_revenue
  FROM analytics.orders
  WHERE status = 'Delivered'
    AND placed_at >= NOW() - INTERVAL '12 months'
  GROUP BY DATE_TRUNC('month', placed_at)
)
SELECT
  revenue_month,
  delivered_orders,
  gross_revenue,
  LAG(gross_revenue) OVER (ORDER BY revenue_month) AS previous_month_revenue,
  gross_revenue - LAG(gross_revenue) OVER (ORDER BY revenue_month) AS revenue_change
FROM monthly_revenue
ORDER BY revenue_month DESC;

-- Query 2: Best-selling products by category.
-- JOIN combines order lines with their order status and product dimension.
-- RANK preserves ties instead of arbitrarily selecting one product.
WITH product_sales AS (
  SELECT
    COALESCE(p.category, oi.category_snapshot, 'Uncategorized') AS category,
    oi.product_name_snapshot AS product_name,
    SUM(oi.quantity) AS units_sold,
    SUM(oi.quantity * oi.unit_price) AS item_revenue
  FROM analytics.order_items AS oi
  INNER JOIN analytics.orders AS o ON o.id = oi.order_id
  LEFT JOIN analytics.products AS p ON p.id = oi.product_id
  WHERE o.status = 'Delivered'
  GROUP BY
    COALESCE(p.category, oi.category_snapshot, 'Uncategorized'),
    oi.product_name_snapshot
),
ranked_products AS (
  SELECT
    *,
    RANK() OVER (PARTITION BY category ORDER BY units_sold DESC) AS category_rank
  FROM product_sales
)
SELECT category, product_name, units_sold, item_revenue, category_rank
FROM ranked_products
WHERE category_rank <= 5
ORDER BY category, category_rank, product_name;

-- Query 3: Customer lifetime value and order frequency.
-- LEFT JOIN keeps customers with no delivered orders in the report.
SELECT
  c.source_user_id,
  c.email,
  COUNT(o.id) FILTER (WHERE o.status = 'Delivered') AS delivered_order_count,
  COALESCE(SUM(o.total_amount) FILTER (WHERE o.status = 'Delivered'), 0) AS lifetime_value,
  MAX(o.placed_at) FILTER (WHERE o.status = 'Delivered') AS last_delivered_order_at
FROM analytics.customers AS c
LEFT JOIN analytics.orders AS o ON o.customer_id = c.id
GROUP BY c.id, c.source_user_id, c.email
ORDER BY lifetime_value DESC, c.email;

-- Query 4: Daily rolling 7-day revenue.
WITH daily_revenue AS (
  SELECT
    placed_at::date AS sales_date,
    SUM(total_amount) AS daily_revenue
  FROM analytics.orders
  WHERE status = 'Delivered'
  GROUP BY placed_at::date
)
SELECT
  sales_date,
  daily_revenue,
  SUM(daily_revenue) OVER (
    ORDER BY sales_date
    ROWS BETWEEN 6 PRECEDING AND CURRENT ROW
  ) AS rolling_7_day_revenue
FROM daily_revenue
ORDER BY sales_date DESC;
