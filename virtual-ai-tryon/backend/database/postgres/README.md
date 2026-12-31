# PostgreSQL analytics foundation

## Architecture decision

MongoDB/Mongoose remains the source of truth for live application workflows:
authentication, catalogue management, carts, orders, inventory, and try-on history.

PostgreSQL is introduced as a separate relational analytics store. Its tables contain
reporting snapshots keyed by the original MongoDB document IDs. This avoids a risky
migration of existing application data and gives analytics a relational model suited
to joins, grouped reporting, and window functions.

No live synchronization is enabled by this foundation. Do not point application
writes at PostgreSQL or assume these tables are populated until a separately reviewed
ETL/synchronization task is implemented.

## Schema

Apply migrations in numeric order using a PostgreSQL client:

```bash
psql "$ANALYTICS_DATABASE_URL" -v ON_ERROR_STOP=1 \
  -f backend/database/postgres/migrations/001_create_analytics_schema.sql
```

The migration creates:

- `analytics.customers`: customer dimension; `source_user_id` maps to MongoDB User._id.
- `analytics.products`: product dimension; `source_product_id` maps to MongoDB Product._id.
- `analytics.orders`: order facts and customer relationship; `source_order_id` maps to MongoDB Order._id.
- `analytics.order_items`: order-line facts with immutable product-name/category snapshots.

Money uses `NUMERIC(12, 2)`, not floating-point types. Source IDs are text because
MongoDB ObjectIds are not PostgreSQL integer keys. Foreign keys use internal
PostgreSQL identity IDs. Historical line-item snapshots remain reportable if a
catalogue product is later removed.

## Query practice

Run the examples in `queries/revenue_and_product_analytics.sql` after loading data.
They demonstrate:

1. CTEs for readable intermediate aggregates.
2. INNER and LEFT JOINs across fact and dimension tables.
3. Aggregate FILTER clauses and conditional reporting.
4. RANK and LAG window functions.
5. A rolling seven-day aggregate.
6. Indexes aligned with date, status, customer, and product access patterns.

## Data-loading contract for a future sync job

A future ETL process should:

- Read from MongoDB using a dedicated least-privilege database identity.
- Upsert dimensions before orders, then upsert order lines.
- Use MongoDB document IDs as stable source keys.
- Use `source_updated_at` to support incremental extraction.
- Upsert with `ON CONFLICT` so retries are idempotent.
- Preserve order-item snapshots from the order document rather than recomputing
  historical revenue from today's product price.
- Exclude cancelled orders from revenue metrics, as the sample queries do.
- Record sync checkpoints and failures; never silently advance a checkpoint after
  a partial batch failure.

## Environment

The schema can be provisioned independently. The Express application does not yet
open a PostgreSQL connection and no PostgreSQL credentials are required to run the
existing MongoDB-backed application. A later integration task should add the
PostgreSQL driver, connection-pool lifecycle, readiness checks, and protected
analytics endpoints together with a generated package lockfile and live database
tests.

Never commit database URLs, credentials, or production customer data.
