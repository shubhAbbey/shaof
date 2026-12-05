import type { Pool } from 'pg';

/**
 * Additive, versioned PostgreSQL DDL for ATEEVRA first-party attribution,
 * GA4 transactional outbox, daily rollups, and 1-month Excel archive staging.
 *
 * Strictly zero edits to Medusa core commerce tables or Strapi CMS tables.
 */
export const ANALYTICS_SCHEMA_UP_SQL: string[] = [
  `CREATE TABLE IF NOT EXISTS "marketing_campaigns" (
    "id" uuid NOT NULL DEFAULT gen_random_uuid(),
    "utm_id" varchar(64) NULL,
    "campaign_name" varchar(128) NOT NULL,
    "source" varchar(128) NOT NULL,
    "medium" varchar(64) NOT NULL,
    "source_platform" varchar(64) NULL,
    "status" varchar(32) NOT NULL DEFAULT 'active',
    "ad_spend_inr" numeric(14,2) NULL,
    "currency" varchar(8) NOT NULL DEFAULT 'INR',
    "target_landing_url" text NULL,
    "start_at" timestamptz NULL,
    "end_at" timestamptz NULL,
    "created_at" timestamptz NOT NULL DEFAULT now(),
    "updated_at" timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT "marketing_campaigns_pkey" PRIMARY KEY ("id")
  );`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "idx_marketing_campaigns_unique_slug"
    ON "marketing_campaigns" ("source", "medium", "campaign_name");`,

  `CREATE TABLE IF NOT EXISTS "analytics_archive_batches" (
    "id" uuid NOT NULL DEFAULT gen_random_uuid(),
    "batch_label" varchar(128) NOT NULL,
    "cutoff_before_date" date NOT NULL,
    "file_name" varchar(255) NOT NULL,
    "file_path" text NOT NULL,
    "file_sha256" varchar(64) NOT NULL,
    "file_size_bytes" bigint NOT NULL DEFAULT 0,
    "row_counts" jsonb NOT NULL DEFAULT '{}'::jsonb,
    "status" varchar(40) NOT NULL DEFAULT 'READY_FOR_DOWNLOAD',
    "download_count" integer NOT NULL DEFAULT 0,
    "last_downloaded_at" timestamptz NULL,
    "purged_by_admin_id" varchar(128) NULL,
    "purged_at" timestamptz NULL,
    "created_at" timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT "analytics_archive_batches_pkey" PRIMARY KEY ("id")
  );`,
  `CREATE INDEX IF NOT EXISTS "idx_archive_batches_status_created"
    ON "analytics_archive_batches" ("status", "created_at" DESC);`,

  `CREATE TABLE IF NOT EXISTS "analytics_visitors" (
    "id" varchar(96) NOT NULL,
    "first_customer_id" varchar(128) NULL,
    "first_touch_attribution_id" uuid NULL,
    "last_non_direct_attribution_id" uuid NULL,
    "ga_client_id" varchar(128) NULL,
    "consent_analytics" boolean NOT NULL DEFAULT false,
    "consent_marketing" boolean NOT NULL DEFAULT false,
    "consent_version" varchar(32) NULL,
    "consent_updated_at" timestamptz NULL,
    "first_seen_at" timestamptz NOT NULL DEFAULT now(),
    "last_seen_at" timestamptz NOT NULL DEFAULT now(),
    "created_at" timestamptz NOT NULL DEFAULT now(),
    "updated_at" timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT "analytics_visitors_pkey" PRIMARY KEY ("id")
  );`,
  `CREATE INDEX IF NOT EXISTS "idx_analytics_visitors_customer"
    ON "analytics_visitors" ("first_customer_id") WHERE "first_customer_id" IS NOT NULL;`,
  `CREATE INDEX IF NOT EXISTS "idx_analytics_visitors_last_seen"
    ON "analytics_visitors" ("last_seen_at" DESC);`,

  `CREATE TABLE IF NOT EXISTS "analytics_sessions" (
    "id" varchar(96) NOT NULL,
    "visitor_id" varchar(96) NOT NULL,
    "customer_id" varchar(128) NULL,
    "session_attribution_id" uuid NULL,
    "source" varchar(128) NOT NULL DEFAULT '(direct)',
    "medium" varchar(64) NOT NULL DEFAULT '(none)',
    "campaign" varchar(128) NULL,
    "entry_page" text NOT NULL DEFAULT '/',
    "exit_page" text NOT NULL DEFAULT '/',
    "device_category" varchar(32) NOT NULL DEFAULT 'desktop',
    "country_code" varchar(8) NOT NULL DEFAULT 'IN',
    "ga_session_id" varchar(64) NULL,
    "page_views_count" integer NOT NULL DEFAULT 1,
    "engagement_time_ms" integer NOT NULL DEFAULT 0,
    "is_bot" boolean NOT NULL DEFAULT false,
    "started_at" timestamptz NOT NULL DEFAULT now(),
    "last_activity_at" timestamptz NOT NULL DEFAULT now(),
    "ended_at" timestamptz NULL,
    "archive_batch_id" uuid NULL,
    CONSTRAINT "analytics_sessions_pkey" PRIMARY KEY ("id")
  );`,
  `CREATE INDEX IF NOT EXISTS "idx_analytics_sessions_visitor_started"
    ON "analytics_sessions" ("visitor_id", "started_at" DESC);`,
  `CREATE INDEX IF NOT EXISTS "idx_analytics_sessions_channel_started"
    ON "analytics_sessions" ("source", "medium", "campaign", "started_at" DESC) WHERE "is_bot" = false;`,
  `CREATE INDEX IF NOT EXISTS "idx_analytics_sessions_archive"
    ON "analytics_sessions" ("archive_batch_id", "started_at") WHERE "archive_batch_id" IS NOT NULL;`,

  `CREATE TABLE IF NOT EXISTS "marketing_attributions" (
    "id" uuid NOT NULL DEFAULT gen_random_uuid(),
    "visitor_id" varchar(96) NOT NULL,
    "session_id" varchar(96) NOT NULL,
    "campaign_registry_id" uuid NULL,
    "touch_classification" varchar(32) NOT NULL,
    "is_direct" boolean NOT NULL DEFAULT false,
    "resolved_source" varchar(128) NOT NULL DEFAULT '(direct)',
    "resolved_medium" varchar(64) NOT NULL DEFAULT '(none)',
    "resolved_campaign" varchar(128) NULL,
    "utm_source" varchar(128) NULL,
    "utm_medium" varchar(64) NULL,
    "utm_campaign" varchar(128) NULL,
    "utm_id" varchar(64) NULL,
    "utm_term" varchar(128) NULL,
    "utm_content" varchar(128) NULL,
    "utm_source_platform" varchar(64) NULL,
    "utm_creative_format" varchar(64) NULL,
    "utm_marketing_tactic" varchar(64) NULL,
    "click_ids" jsonb NOT NULL DEFAULT '{}'::jsonb,
    "landing_url" text NOT NULL DEFAULT '/',
    "landing_path" varchar(512) NOT NULL DEFAULT '/',
    "referrer_url" text NULL,
    "referrer_host" varchar(255) NULL,
    "device_category" varchar(32) NOT NULL DEFAULT 'desktop',
    "browser_family" varchar(64) NULL,
    "os_family" varchar(64) NULL,
    "country_code" varchar(8) NOT NULL DEFAULT 'IN',
    "captured_at" timestamptz NOT NULL DEFAULT now(),
    "archive_batch_id" uuid NULL,
    CONSTRAINT "marketing_attributions_pkey" PRIMARY KEY ("id")
  );`,
  `CREATE INDEX IF NOT EXISTS "idx_marketing_attr_visitor_captured"
    ON "marketing_attributions" ("visitor_id", "captured_at" DESC);`,
  `CREATE INDEX IF NOT EXISTS "idx_marketing_attr_utm_captured"
    ON "marketing_attributions" ("utm_source", "utm_medium", "utm_campaign", "captured_at" DESC);`,
  `CREATE INDEX IF NOT EXISTS "idx_marketing_attr_archive"
    ON "marketing_attributions" ("archive_batch_id", "captured_at") WHERE "archive_batch_id" IS NOT NULL;`,

  `CREATE TABLE IF NOT EXISTS "analytics_events" (
    "id" uuid NOT NULL DEFAULT gen_random_uuid(),
    "event_idempotency_key" varchar(160) NULL,
    "event_name" varchar(64) NOT NULL,
    "visitor_id" varchar(96) NOT NULL,
    "session_id" varchar(96) NOT NULL,
    "customer_id" varchar(128) NULL,
    "cart_id" varchar(128) NULL,
    "order_id" varchar(128) NULL,
    "product_id" varchar(128) NULL,
    "category_handle" varchar(128) NULL,
    "page_path" text NOT NULL DEFAULT '/',
    "metadata" jsonb NOT NULL DEFAULT '{}'::jsonb,
    "occurred_at" timestamptz NOT NULL DEFAULT now(),
    "archive_batch_id" uuid NULL,
    CONSTRAINT "analytics_events_pkey" PRIMARY KEY ("id")
  );`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "idx_analytics_events_idempotency"
    ON "analytics_events" ("event_idempotency_key") WHERE "event_idempotency_key" IS NOT NULL;`,
  `CREATE INDEX IF NOT EXISTS "idx_analytics_events_name_occurred"
    ON "analytics_events" ("event_name", "occurred_at" DESC);`,
  `CREATE INDEX IF NOT EXISTS "idx_analytics_events_session_occurred"
    ON "analytics_events" ("session_id", "occurred_at");`,
  `CREATE INDEX IF NOT EXISTS "idx_analytics_events_archive"
    ON "analytics_events" ("archive_batch_id", "occurred_at") WHERE "archive_batch_id" IS NOT NULL;`,

  `CREATE TABLE IF NOT EXISTS "analytics_customer_attributions" (
    "customer_id" varchar(128) NOT NULL,
    "first_visitor_id" varchar(96) NULL,
    "first_touch_attribution_id" uuid NULL,
    "last_non_direct_attribution_id" uuid NULL,
    "registration_session_attribution_id" uuid NULL,
    "registered_at" timestamptz NOT NULL DEFAULT now(),
    "updated_at" timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT "analytics_customer_attributions_pkey" PRIMARY KEY ("customer_id")
  );`,
  `CREATE INDEX IF NOT EXISTS "idx_customer_attr_first_touch"
    ON "analytics_customer_attributions" ("first_touch_attribution_id");`,
  `CREATE INDEX IF NOT EXISTS "idx_customer_attr_last_touch"
    ON "analytics_customer_attributions" ("last_non_direct_attribution_id");`,

  `CREATE TABLE IF NOT EXISTS "analytics_cart_attributions" (
    "cart_id" varchar(128) NOT NULL,
    "visitor_id" varchar(96) NULL,
    "session_id" varchar(96) NULL,
    "customer_id" varchar(128) NULL,
    "first_touch_attribution_id" uuid NULL,
    "last_non_direct_attribution_id" uuid NULL,
    "cart_session_attribution_id" uuid NULL,
    "created_at" timestamptz NOT NULL DEFAULT now(),
    "updated_at" timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT "analytics_cart_attributions_pkey" PRIMARY KEY ("cart_id")
  );`,
  `CREATE INDEX IF NOT EXISTS "idx_cart_attr_customer"
    ON "analytics_cart_attributions" ("customer_id") WHERE "customer_id" IS NOT NULL;`,

  `CREATE TABLE IF NOT EXISTS "analytics_leads" (
    "id" uuid NOT NULL DEFAULT gen_random_uuid(),
    "lead_type" varchar(48) NOT NULL,
    "status" varchar(32) NOT NULL DEFAULT 'new',
    "marketing_opt_in" boolean NOT NULL DEFAULT false,
    "visitor_id" varchar(96) NULL,
    "session_id" varchar(96) NULL,
    "customer_id" varchar(128) NULL,
    "contact_hash" varchar(128) NULL,
    "contact_domain" varchar(128) NULL,
    "lead_name" varchar(120) NULL,
    "landing_path" text NULL,
    "first_touch_attribution_id" uuid NULL,
    "last_non_direct_attribution_id" uuid NULL,
    "conversion_session_attribution_id" uuid NULL,
    "metadata" jsonb NOT NULL DEFAULT '{}'::jsonb,
    "created_at" timestamptz NOT NULL DEFAULT now(),
    "archive_batch_id" uuid NULL,
    CONSTRAINT "analytics_leads_pkey" PRIMARY KEY ("id")
  );`,
  `CREATE INDEX IF NOT EXISTS "idx_analytics_leads_created_type"
    ON "analytics_leads" ("created_at" DESC, "lead_type");`,
  `CREATE INDEX IF NOT EXISTS "idx_analytics_leads_contact_type"
    ON "analytics_leads" ("contact_hash", "lead_type") WHERE "contact_hash" IS NOT NULL;`,

  `CREATE TABLE IF NOT EXISTS "analytics_conversion_attributions" (
    "id" uuid NOT NULL DEFAULT gen_random_uuid(),
    "conversion_key" varchar(160) NOT NULL,
    "conversion_type" varchar(48) NOT NULL,
    "order_id" varchar(128) NULL,
    "order_source" varchar(32) NULL,
    "cart_id" varchar(128) NULL,
    "lead_id" uuid NULL,
    "customer_id" varchar(128) NULL,
    "visitor_id" varchar(96) NULL,
    "session_id" varchar(96) NULL,
    "payment_provider" varchar(48) NULL,
    "payment_status" varchar(48) NULL,
    "conversion_status" varchar(48) NOT NULL DEFAULT 'confirmed',
    "revenue_inr" numeric(14,2) NOT NULL DEFAULT 0,
    "currency" varchar(8) NOT NULL DEFAULT 'INR',
    "first_touch_attribution_id" uuid NULL,
    "last_non_direct_attribution_id" uuid NULL,
    "conversion_session_attribution_id" uuid NULL,
    "line_items_summary" jsonb NOT NULL DEFAULT '[]'::jsonb,
    "converted_at" timestamptz NOT NULL DEFAULT now(),
    "updated_at" timestamptz NOT NULL DEFAULT now(),
    "archive_batch_id" uuid NULL,
    CONSTRAINT "analytics_conversion_attributions_pkey" PRIMARY KEY ("id")
  );`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "idx_conversion_attr_unique_key"
    ON "analytics_conversion_attributions" ("conversion_key");`,
  `CREATE INDEX IF NOT EXISTS "idx_conversion_attr_order_id"
    ON "analytics_conversion_attributions" ("order_id") WHERE "order_id" IS NOT NULL;`,
  `CREATE INDEX IF NOT EXISTS "idx_conversion_attr_converted_status"
    ON "analytics_conversion_attributions" ("converted_at" DESC, "conversion_status");`,
  `CREATE INDEX IF NOT EXISTS "idx_conversion_attr_first_touch"
    ON "analytics_conversion_attributions" ("first_touch_attribution_id");`,
  `CREATE INDEX IF NOT EXISTS "idx_conversion_attr_last_touch"
    ON "analytics_conversion_attributions" ("last_non_direct_attribution_id");`,

  `CREATE TABLE IF NOT EXISTS "analytics_ga4_outbox" (
    "id" uuid NOT NULL DEFAULT gen_random_uuid(),
    "idempotency_key" varchar(160) NOT NULL,
    "event_name" varchar(64) NOT NULL,
    "order_id" varchar(128) NULL,
    "visitor_id" varchar(96) NULL,
    "ga_client_id" varchar(128) NOT NULL,
    "ga_session_id" varchar(64) NULL,
    "payload" jsonb NOT NULL,
    "status" varchar(32) NOT NULL DEFAULT 'PENDING',
    "attempt_count" integer NOT NULL DEFAULT 0,
    "max_attempts" integer NOT NULL DEFAULT 8,
    "next_retry_at" timestamptz NOT NULL DEFAULT now(),
    "last_error" text NULL,
    "sent_at" timestamptz NULL,
    "created_at" timestamptz NOT NULL DEFAULT now(),
    "updated_at" timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT "analytics_ga4_outbox_pkey" PRIMARY KEY ("id")
  );`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "idx_ga4_outbox_idempotency"
    ON "analytics_ga4_outbox" ("idempotency_key");`,
  `CREATE INDEX IF NOT EXISTS "idx_ga4_outbox_retry_queue"
    ON "analytics_ga4_outbox" ("status", "next_retry_at")
    WHERE "status" IN ('PENDING', 'FAILED_RETRY');`,

  `CREATE TABLE IF NOT EXISTS "analytics_daily_rollups" (
    "rollup_date" date NOT NULL,
    "source" varchar(128) NOT NULL DEFAULT '(direct)',
    "medium" varchar(64) NOT NULL DEFAULT '(none)',
    "campaign" varchar(128) NOT NULL DEFAULT '(none)',
    "landing_path" varchar(512) NOT NULL DEFAULT '/',
    "device_category" varchar(32) NOT NULL DEFAULT 'desktop',
    "visitors_count" integer NOT NULL DEFAULT 0,
    "sessions_count" integer NOT NULL DEFAULT 0,
    "page_views_count" integer NOT NULL DEFAULT 0,
    "add_to_cart_count" integer NOT NULL DEFAULT 0,
    "checkout_starts_count" integer NOT NULL DEFAULT 0,
    "registrations_count" integer NOT NULL DEFAULT 0,
    "leads_count" integer NOT NULL DEFAULT 0,
    "newsletter_count" integer NOT NULL DEFAULT 0,
    "confirmed_orders_count" integer NOT NULL DEFAULT 0,
    "cod_orders_count" integer NOT NULL DEFAULT 0,
    "gross_revenue_inr" numeric(14,2) NOT NULL DEFAULT 0,
    "updated_at" timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT "analytics_daily_rollups_pkey" PRIMARY KEY (
      "rollup_date", "source", "medium", "campaign", "landing_path", "device_category"
    )
  );`,
];

export const ANALYTICS_SCHEMA_DOWN_SQL: string[] = [
  `DROP TABLE IF EXISTS "analytics_daily_rollups" CASCADE;`,
  `DROP TABLE IF EXISTS "analytics_ga4_outbox" CASCADE;`,
  `DROP TABLE IF EXISTS "analytics_conversion_attributions" CASCADE;`,
  `DROP TABLE IF EXISTS "analytics_leads" CASCADE;`,
  `DROP TABLE IF EXISTS "analytics_cart_attributions" CASCADE;`,
  `DROP TABLE IF EXISTS "analytics_customer_attributions" CASCADE;`,
  `DROP TABLE IF EXISTS "analytics_events" CASCADE;`,
  `DROP TABLE IF EXISTS "marketing_attributions" CASCADE;`,
  `DROP TABLE IF EXISTS "analytics_sessions" CASCADE;`,
  `DROP TABLE IF EXISTS "analytics_visitors" CASCADE;`,
  `DROP TABLE IF EXISTS "analytics_archive_batches" CASCADE;`,
  `DROP TABLE IF EXISTS "marketing_campaigns" CASCADE;`,
];

let ensuredPromise: Promise<void> | null = null;

/**
 * Ensures all analytics tables & indexes exist idempotently in medusa_db.
 */
export async function ensureAnalyticsSchema(pool: Pool, force = false): Promise<void> {
  if (!ensuredPromise || force) {
    ensuredPromise = (async () => {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await client.query(`SELECT pg_advisory_xact_lock(hashtext('ateevra_analytics_schema_v1'));`);
        for (const stmt of ANALYTICS_SCHEMA_UP_SQL) {
          await client.query(stmt);
        }
        await client.query('COMMIT');
      } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        ensuredPromise = null;
        throw err;
      } finally {
        client.release();
      }
    })();
  }
  return ensuredPromise;
}
