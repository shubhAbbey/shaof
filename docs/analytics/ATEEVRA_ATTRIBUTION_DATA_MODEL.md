# ATEEVRA — First-Party Marketing Attribution Data Model & Attribution Rules

**Document Status:** Phase A Design Specification (No Database Migrations Executed Yet)  
**Target Database:** Existing PostgreSQL `medusa_db` (Isolated `analytics_*` and `marketing_*` tables via additive migrations; zero edits to Medusa core commerce tables or `strapi_db`)  
**Date:** 2026-12-05

---

## 1. Architectural Decisions

1. **Reuse `medusa_db` & Existing `pg` / Medusa Migration Infrastructure:** Store first-party attribution tables inside `medusa_db` alongside Medusa's commerce entities cleanly without provisioning a second database cluster.
2. **Soft References to Dual-Persisted Order & Admin Records:** Because `apps/storefront/src/lib/checkout/checkout-service.ts` supports both Medusa PostgreSQL orders AND Redis fallback orders (`order_${Date.now()}_...`), and `SuperAdminAuthEngine` stores admin identities in memory, conversion tables MUST store `customer_id`, `cart_id`, and `order_id` as indexed `varchar(128)` identifiers rather than hard SQL foreign keys that would fail when Redis fallback orders occur.
3. **Immutable First-Touch Guarantee:** Never overwrite existing first-touch attribution records on repeat or direct visits.
4. **Zero Sensitive PII in Analytics Tables:** Do NOT duplicate raw phone numbers, emails, OTPs, street addresses, or Razorpay signatures into analytics event or session tables (leads store only what lead capture minimally requires with explicit consent & retention pruning).

---

## 2. Database Entity Relationship Diagram (Proposed Schema)

```mermaid
erDiagram
    marketing_campaigns ||--o{ marketing_attributions : "referenced_by"
    analytics_visitors ||--o{ analytics_sessions : "starts"
    analytics_visitors ||--o{ marketing_attributions : "receives"
    analytics_visitors ||--o{ analytics_events : "triggers"
    analytics_sessions ||--o{ marketing_attributions : "captures"
    analytics_sessions ||--o{ analytics_events : "contains"
    marketing_attributions ||--o{ analytics_customer_attributions : "first_touch_or_last_touch"
    marketing_attributions ||--o{ analytics_cart_attributions : "first_touch_or_last_touch"
    marketing_attributions ||--o{ analytics_conversion_attributions : "first_touch_last_non_direct_session"
    marketing_attributions ||--o{ analytics_leads : "attributes"
    analytics_archive_batches ||--o{ analytics_events : "archives"
    analytics_archive_batches ||--o{ analytics_sessions : "archives"
    analytics_archive_batches ||--o{ analytics_conversion_attributions : "archives"

    analytics_ga4_outbox {
        uuid id PK
        varchar idempotency_key UK
        varchar event_name
        varchar order_id
        varchar visitor_id
        varchar ga_client_id
        varchar ga_session_id
        jsonb payload
        varchar status
        integer attempt_count
        integer max_attempts
        timestamptz next_retry_at
        text last_error
        timestamptz sent_at
        timestamptz created_at
        timestamptz updated_at
    }

    analytics_archive_batches {
        uuid id PK
        varchar batch_label
        date cutoff_before_date
        varchar file_name
        text file_path
        varchar file_sha256
        bigint file_size_bytes
        jsonb row_counts
        varchar status
        integer download_count
        timestamptz last_downloaded_at
        varchar purged_by_admin_id
        timestamptz purged_at
        timestamptz created_at
    }

    analytics_daily_rollups {
        date rollup_date PK
        varchar source PK
        varchar medium PK
        varchar campaign PK
        varchar landing_path PK
        varchar device_category PK
        integer visitors_count
        integer sessions_count
        integer page_views_count
        integer cart_additions_count
        integer checkout_starts_count
        integer registrations_count
        integer leads_count
        integer newsletter_count
        integer confirmed_orders_count
        integer cod_orders_count
        numeric gross_revenue_inr
        timestamptz updated_at
    }

    analytics_visitors {
        varchar id PK
        varchar first_customer_id
        uuid first_touch_attribution_id
        uuid last_non_direct_attribution_id
        varchar ga_client_id
        timestamptz first_seen_at
        timestamptz last_seen_at
        boolean consent_analytics
        boolean consent_marketing
        timestamptz created_at
        timestamptz updated_at
    }

    marketing_campaigns {
        uuid id PK
        varchar utm_id
        varchar campaign_name
        varchar source
        varchar medium
        varchar source_platform
        varchar status
        numeric ad_spend_inr
        varchar currency
        text target_landing_url
        timestamptz start_at
        timestamptz end_at
        timestamptz created_at
        timestamptz updated_at
    }

    marketing_attributions {
        uuid id PK
        varchar visitor_id FK
        varchar session_id FK
        uuid campaign_registry_id FK
        varchar touch_classification
        boolean is_direct
        varchar utm_source
        varchar utm_medium
        varchar utm_campaign
        varchar utm_id
        varchar utm_term
        varchar utm_content
        varchar utm_source_platform
        varchar utm_creative_format
        varchar utm_marketing_tactic
        jsonb click_ids
        text landing_url
        varchar landing_path
        text referrer_url
        varchar referrer_host
        varchar device_category
        varchar browser_family
        varchar os_family
        varchar country_code
        timestamptz captured_at
    }

    analytics_sessions {
        varchar id PK
        varchar visitor_id FK
        varchar customer_id
        uuid session_attribution_id FK
        varchar source
        varchar medium
        varchar campaign
        text entry_page
        text exit_page
        varchar device_category
        varchar country_code
        varchar ga_session_id
        integer page_views_count
        integer engagement_time_ms
        boolean is_bot
        timestamptz started_at
        timestamptz last_activity_at
        timestamptz ended_at
    }

    analytics_events {
        uuid id PK
        varchar event_idempotency_key UK
        varchar event_name
        varchar visitor_id FK
        varchar session_id FK
        varchar customer_id
        varchar cart_id
        varchar order_id
        varchar product_id
        varchar category_handle
        text page_path
        jsonb metadata
        timestamptz occurred_at
    }

    analytics_customer_attributions {
        varchar customer_id PK
        varchar first_visitor_id FK
        uuid first_touch_attribution_id FK
        uuid last_non_direct_attribution_id FK
        uuid registration_session_attribution_id FK
        timestamptz registered_at
        timestamptz updated_at
    }

    analytics_cart_attributions {
        varchar cart_id PK
        varchar visitor_id FK
        varchar session_id FK
        varchar customer_id
        uuid first_touch_attribution_id FK
        uuid last_non_direct_attribution_id FK
        uuid cart_session_attribution_id FK
        timestamptz created_at
        timestamptz updated_at
    }

    analytics_leads {
        uuid id PK
        varchar visitor_id FK
        varchar session_id FK
        varchar customer_id
        varchar lead_type
        varchar status
        varchar contact_hash
        uuid first_touch_attribution_id FK
        uuid last_non_direct_attribution_id FK
        uuid conversion_session_attribution_id FK
        text landing_path
        jsonb metadata
        timestamptz created_at
    }

    analytics_conversion_attributions {
        uuid id PK
        varchar conversion_key UK
        varchar conversion_type
        varchar order_id
        varchar order_source
        varchar cart_id
        varchar lead_id
        varchar customer_id
        varchar visitor_id FK
        varchar session_id FK
        varchar payment_provider
        varchar payment_status
        varchar conversion_status
        numeric revenue_inr
        varchar currency
        uuid first_touch_attribution_id FK
        uuid last_non_direct_attribution_id FK
        uuid conversion_session_attribution_id FK
        jsonb line_items_summary
        timestamptz converted_at
        timestamptz updated_at
    }
```

---

## 3. Core Identifiers & Storage Contract

| Identifier | Cookie / Storage Mechanism | Lifetime / Window | Authoritative Persistence |
| :--- | :--- | :--- | :--- |
| **`visitor_id`** (`ateevra_vid`) | First-party cookie `ateevra_vid` (`vis_<uuidv4>`, `SameSite=Lax`, `Path=/`, HTTP-accessible only if read by client script OR HTTP-only + synced via `/api/analytics/session` context) | **365 days** sliding renewal (subject to consent rule) | Postgres `analytics_visitors` |
| **`session_id`** (`ateevra_sid`) | First-party cookie `ateevra_sid` (`ses_<uuidv4>`, `SameSite=Lax`, `Path=/`) + `sessionStorage` tab sync | **30 minutes** inactivity timeout OR midnight/campaign change (GA4-aligned session boundary!) | Postgres `analytics_sessions` + Redis short TTL `analytics:session:{sid}` |
| **`first_touch_attribution_id`** | Stored inside Postgres `analytics_visitors` + compact signed summary cookie/Redis | **90-day attribution window** (or permanent customer acquisition tie in `analytics_customer_attributions`) | Postgres `marketing_attributions` |
| **`last_non_direct_attribution_id`** | Updated ONLY when a visitor arrives with explicit UTMs, recognized external click ID (`gclid`, `fbclid`, etc.), or non-self external referrer | **30-day conversion attribution window** *(configurable in Super Admin MVP Phase 2)* | Postgres `marketing_attributions` |
| **`ga_client_id` / `ga_session_id`** | Read safely from `_ga` / `_ga_<MEASUREMENT_ID>` cookies when `gtag.js` runs | Follows GA4 session lifetime | Postgres `analytics_sessions` (used ONLY for server-side Measurement Protocol session stitching) |

---

## 4. Exact Attribution Resolution Rules (First-Touch vs Last Non-Direct vs Direct)

When any inbound request hits a storefront route:

1. **Campaign Change Detection (`New Non-Direct Touch`):**
   - Extract normalized `utm_*`, `click_ids`, and `referrer_host` via the Attribution URL Parser.
   - Classify touch:
     - `explicit_utm`: at least one `utm_*` param is present.
     - `click_id_only`: external ad click ID (`gclid`, `fbclid`, `gbraid`, `wbraid`, `ttclid`, `msclkid`, `li_fat_id`) is present with no UTMs.
     - `organic_or_referral`: non-self external `referrer_host` (`google.*`, `instagram.com`, blog, etc.) is present with no UTMs or click IDs.
     - `direct`: none of the above (or self-referral from `ateevra.com`/`ateevra.in`/`localhost`).
2. **Direct Visit Rule (Non-Destructive Guarantee):**
   - If the visitor ALREADY holds a non-direct `last_non_direct_attribution_id` within the lookback window (`30` days), a subsequent `direct` visit creates a new `analytics_sessions` row marked `(direct) / (none)` for **session attribution**, **MUST NOT overwrite `last_non_direct_attribution_id`**, and **MUST NEVER overwrite `first_touch_attribution_id`**.
3. **New Campaign Touch While Returning:**
   - Example Scenario 10 (`Instagram Ad` on Day 1 -> `Google Ads` on Day 3 -> Purchase on Day 3):
     - Day 1: creates `attr_1 (instagram / paid_social)`. Sets `visitor.first_touch_attribution_id = attr_1`, `visitor.last_non_direct_attribution_id = attr_1`.
     - Day 3: arrives with `?utm_source=google&utm_medium=cpc&gclid=...`. Creates `attr_2 (google / cpc)`. Preserves `visitor.first_touch_attribution_id = attr_1` UNCHANGED, updates `visitor.last_non_direct_attribution_id = attr_2`, and starts a new `analytics_sessions` tied to `attr_2`.
     - Day 3 Purchase: writes `analytics_conversion_attributions` referencing BOTH `first_touch_attribution_id = attr_1` AND `last_non_direct_attribution_id = attr_2` + `conversion_session_attribution_id = attr_2`.
4. **Internal Navigation Rule:**
   - Client-side route transitions inside `apps/storefront` NEVER mint a new `marketing_attributions` row unless the incoming URL explicitly arrived from an external domain/campaign parameter not matching the current active touch.
5. **Reconciliation During Authentication & Cart Merge:**
   - At `POST /api/auth/otp/verify`, resolve current `visitor_id` / `session_id` + guest `cart_id`:
     - Upsert `analytics_customer_attributions` using `ON CONFLICT (customer_id) DO NOTHING` for `first_touch_attribution_id` (guaranteeing returning customers keep original registration acquisition even when logging in on a new device/campaign!) while safely updating `last_non_direct_attribution_id` only if newer non-direct touch exists.
     - Reconcile `analytics_cart_attributions` seamlessly across `MedusaCartService.reconcileCartOnLogin` when guest cart merges into customer cart.

---

## 5. Indexing, 1-Month Hot Retention, Safe Excel Archive & Deletion

### 5.1 Required Indexes
- `marketing_attributions (visitor_id, captured_at DESC)` and `(utm_source, utm_medium, utm_campaign, captured_at DESC)`
- `analytics_sessions (visitor_id, started_at DESC)` and `(source, medium, campaign, started_at DESC)` where `is_bot = false`
- `analytics_events (event_name, occurred_at DESC)`, `(occurred_at)`, `(session_id, occurred_at)`, and unique `(event_idempotency_key)`
- `analytics_conversion_attributions (converted_at DESC, conversion_status)`, `(first_touch_attribution_id)`, `(last_non_direct_attribution_id)`, partial `(order_id) WHERE order_id IS NOT NULL`
- `analytics_leads (created_at DESC, lead_type)` and `(contact_hash, lead_type)`
- `analytics_ga4_outbox (status, next_retry_at) WHERE status IN ('PENDING', 'FAILED_RETRY')`

### 5.2 Better, Safest & Cheapest 1-Month Retention -> Excel Archive -> Zero-Loss Deletion Design
To satisfy **1-month DB retention (`<= 30 days`) + downloadable Excel archive + automatic/confirmed deletion upon download without losing any data or adding paid cloud infrastructure**:

1. **Zero-Cost OOXML `.xlsx` Generation:** Pure TypeScript OOXML generator built over Node's native `zlib` (`deflateRawSync`) generates multi-sheet `.xlsx` workbooks (`Summary_Rollup`, `Sessions`, `Events`, `Marketing_Attributions`, `Conversions`, `Leads`, `Manifest_Checksum`) with **$0 third-party dependencies** and no external spreadsheet CVEs.
2. **Pre-Purge Daily Rollup Safety Net (`analytics_daily_rollups`):** Before any batch > 30 days old is purged, SQL aggregates exact counts and INR revenue into compact `analytics_daily_rollups` rows (~tens of rows/day) so historical KPI trends never disappear from Super Admin reporting.
3. **Two-Phase Commit Staging & Checksum Verification (`analytics_archive_batches`):**
   - **Stage (`READY_FOR_DOWNLOAD`):** Stamped records older than `30` days (`archive_batch_id = batch.id`) are serialized atomically (`tmp -> rename`) to a private server directory (`DATA_DIR/analytics-archives/*.xlsx`, outside `public/`), computing `file_sha256` and exact per-table `row_counts`. No DB rows are deleted during staging.
   - **Download (`DOWNLOADED_PENDING_CONFIRM`):** Super Admin (`requireTenantAuth` MFA) downloads the `.xlsx` workbook cleanly; HTTP streaming **never deletes DB rows mid-stream**, preventing permanent data loss if the browser/network drops mid-download.
   - **Confirmed Purge (`PURGED_AFTER_DOWNLOAD`):** Only after complete download verification (explicit `"Confirm Downloaded & Purge DB Rows"` with `batch_id` + optional SHA-256 verification & Step-Up/MFA admin session — OR explicitly enabled post-verified purge flag cleanly), a PostgreSQL transaction verifies `status IN ('DOWNLOADED_PENDING_CONFIRM', 'READY_FOR_DOWNLOAD')` (`download_count >= 1`), deletes ONLY rows matching `archive_batch_id = batch.id`, updates `purged_at` + `purged_by_admin_id`, keeps the tiny metadata receipt in `analytics_archive_batches`, and removes the temporary `.xlsx` staging file cleanly.
4. **Cost & Safety Tradeoff:** Keeps `medusa_db` lean (hot 30-day window), requires `$0` external storage/S3/BI tooling initially, protects against broken HTTP transfers, and preserves long-term aggregated KPIs cleanly.

### 5.3 Transactional GA4 Measurement Protocol Outbox (`analytics_ga4_outbox`)
- When `CheckoutService.completeCart` persists an authoritative order (verified Razorpay payment, webhook capture, or confirmed COD order), `analytics_conversion_attributions` and `analytics_ga4_outbox` (`idempotency_key = 'purchase:' || order_id`) are written atomically (`ON CONFLICT (idempotency_key) DO NOTHING`).
- Non-blocking dispatcher attempts immediate HTTP POST to `/mp/collect`, marking `SENT` on `2xx`, or `FAILED_RETRY` with exponential backoff (`next_retry_at`) up to `max_attempts = 8` for background/manual flush—preventing dropped conversions on transient Google API failures and blocking zero checkout responses.

---

## 6. MVP Phase 2 Extensibility

Designed cleanly without forcing schema rewrites in future MVP Phase 2:
- `marketing_campaigns` natively accommodates future Super Admin campaign CRUD, UTM link generator, budget/ad-spend CSV/API imports (`ad_spend_inr`), ROI/CPL/ROAS formulas, and platform integrations.
- Storing distinct `first_touch_attribution_id`, `last_non_direct_attribution_id`, and `conversion_session_attribution_id` + raw `analytics_events` allows future multi-touch (linear, time-decay, custom attribution windows) calculations dynamically via SQL queries/rollups without re-collecting traffic.
- `analytics_conversion_attributions.line_items_summary` (`jsonb` containing `product_id`, `merchant_id`, `quantity`, `line_total_inr`) unlocks future per-product & per-merchant campaign revenue attribution cleanly.
