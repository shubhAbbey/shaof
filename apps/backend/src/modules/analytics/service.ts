import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { Pool } from 'pg';
import {
  parseAttributionFromUrl,
  type AnalyticsAcquisitionRowDto,
  type AnalyticsCampaignRowDto,
  type AnalyticsConversionRowDto,
  type AnalyticsLandingPageRowDto,
  type AnalyticsOverviewDto,
  type ArchiveBatchDto,
  type LeadType,
  type ParsedAttributionTouch,
} from '@ecom/types';
import { ensureAnalyticsSchema } from './schema';
import { enqueueGa4PurchaseOutbox, processGa4OutboxBatch, type FetchImpl } from './ga4-outbox';
import { buildXlsxWorkbookBuffer } from './xlsx-writer';

const DEFAULT_DB_URL =
  process.env.DATABASE_URL ||
  'postgres://postgres:postgres_secure_password@localhost:5432/medusa_db';

let sharedPool: Pool | null = null;

export function getAnalyticsPool(): Pool {
  if (!sharedPool) {
    sharedPool = new Pool({
      connectionString: process.env.DATABASE_URL || DEFAULT_DB_URL,
      max: 10,
      idleTimeoutMillis: 15000,
    });
  }
  return sharedPool;
}

export function getArchiveStorageDir(): string {
  const configured = (process.env.ANALYTICS_ARCHIVE_DIR || '').trim();
  if (configured) return configured;
  return path.resolve(process.cwd(), 'data', 'analytics-archives');
}

function hashContactIdentifier(rawContact: string | undefined | null): {
  contactHash: string | null;
  contactDomain: string | null;
} {
  if (!rawContact || typeof rawContact !== 'string') {
    return { contactHash: null, contactDomain: null };
  }
  const normalized = rawContact.trim().toLowerCase();
  if (!normalized) return { contactHash: null, contactDomain: null };

  const salt = process.env.ANALYTICS_ATTRIBUTION_SALT || process.env.OTP_SECRET || 'ateevra_analytics_salt_dev';
  const contactHash = crypto.createHmac('sha256', salt).update(normalized).digest('hex');
  const atIndex = normalized.indexOf('@');
  const contactDomain = atIndex > 0 ? normalized.slice(atIndex + 1).slice(0, 128) : null;
  return { contactHash, contactDomain };
}

export function detectDeviceCategory(userAgent: string | null | undefined): string {
  const ua = (userAgent || '').toLowerCase();
  if (!ua) return 'desktop';
  if (/ipad|tablet|playbook|silk|(android(?!.*mobi))/i.test(ua)) return 'tablet';
  if (/mobi|iphone|ipod|android|blackberry|iemobile|opera mini/i.test(ua)) return 'mobile';
  return 'desktop';
}

export function isLikelyBotUserAgent(userAgent: string | null | undefined): boolean {
  const ua = (userAgent || '').toLowerCase();
  if (!ua) return false;
  return /(googlebot|bingbot|slurp|duckduckbot|baiduspider|yandexbot|facebookexternalhit|twitterbot|rogerbot|linkedinbot|embedly|quora|pinterest|ahrefsbot|semrushbot|headlesschrome\/[0-9]|lighthouse|ptst|curl\/|python-requests)/i.test(
    ua
  );
}

export interface CollectVisitInput {
  visitorId: string;
  sessionId: string;
  landingUrl: string;
  referrerUrl?: string | null;
  gaClientId?: string | null;
  gaSessionId?: string | null;
  customerId?: string | null;
  userAgent?: string | null;
  countryCode?: string | null;
  consentAnalytics: boolean;
  consentMarketing: boolean;
  consentVersion?: string | null;
  forceNewSessionTouch?: boolean;
}

export interface CollectEventInput {
  eventIdempotencyKey?: string;
  eventName: string;
  visitorId: string;
  sessionId: string;
  customerId?: string | null;
  cartId?: string | null;
  orderId?: string | null;
  productId?: string | null;
  categoryHandle?: string | null;
  pagePath?: string;
  metadata?: Record<string, unknown>;
}

export interface RecordLeadInput {
  leadType: LeadType;
  email?: string;
  phone?: string;
  name?: string;
  marketingOptIn: boolean;
  visitorId?: string | null;
  sessionId?: string | null;
  customerId?: string | null;
  landingUrl?: string | null;
  referrerUrl?: string | null;
  metadata?: Record<string, unknown>;
}

export interface RecordConversionInput {
  orderId: string;
  orderSource: 'medusa' | 'bff_redis';
  cartId?: string | null;
  customerId?: string | null;
  visitorId?: string | null;
  sessionId?: string | null;
  gaClientId?: string | null;
  gaSessionId?: string | null;
  paymentProvider: 'razorpay' | 'system_manual';
  paymentStatus: string;
  conversionStatus: 'paid' | 'cod_confirmed' | 'pending' | 'canceled' | 'refunded';
  revenueInr: number;
  shippingInr?: number;
  taxInr?: number;
  items?: Array<{
    productId: string;
    variantId?: string;
    merchantId?: string | null;
    title: string;
    priceInr: number;
    quantity: number;
  }>;
  enforceConsentForGa4?: boolean;
}

export class AnalyticsEngine {
  static async recordVisitAndAttribution(
    input: CollectVisitInput,
    pool: Pool = getAnalyticsPool()
  ): Promise<{
    visitorId: string;
    sessionId: string;
    attributionId: string | null;
    firstTouchAttributionId: string | null;
    lastNonDirectAttributionId: string | null;
    parsedTouch: ParsedAttributionTouch;
  }> {
    await ensureAnalyticsSchema(pool);
    const parsed = parseAttributionFromUrl(input.landingUrl, input.referrerUrl);
    const deviceCategory = detectDeviceCategory(input.userAgent);
    const isBot = isLikelyBotUserAgent(input.userAgent);
    const countryCode = (input.countryCode || 'IN').toUpperCase().slice(0, 8);

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // 1. Register campaign into marketing_campaigns when named campaign exists
      let campaignRegistryId: string | null = null;
      if (parsed.resolvedCampaign) {
        const campRes = await client.query<{ id: string }>(
          `INSERT INTO "marketing_campaigns" (
            "utm_id", "campaign_name", "source", "medium", "source_platform", "target_landing_url"
          ) VALUES ($1, $2, $3, $4, $5, $6)
          ON CONFLICT ("source", "medium", "campaign_name")
          DO UPDATE SET
            "utm_id" = COALESCE("marketing_campaigns"."utm_id", EXCLUDED."utm_id"),
            "updated_at" = now()
          RETURNING "id";`,
          [
            parsed.utm.utm_id,
            parsed.resolvedCampaign,
            parsed.resolvedSource,
            parsed.resolvedMedium,
            parsed.utm.utm_source_platform,
            parsed.landingPath,
          ]
        );
        campaignRegistryId = campRes.rows[0]?.id || null;
      }

      // 2. Ensure visitor row exists cleanly
      await client.query(
        `INSERT INTO "analytics_visitors" (
          "id", "first_customer_id", "ga_client_id", "consent_analytics", "consent_marketing", "consent_version", "consent_updated_at"
        ) VALUES ($1, $2, $3, $4, $5, $6, now())
        ON CONFLICT ("id") DO UPDATE SET
          "first_customer_id" = COALESCE("analytics_visitors"."first_customer_id", EXCLUDED."first_customer_id"),
          "ga_client_id" = COALESCE(EXCLUDED."ga_client_id", "analytics_visitors"."ga_client_id"),
          "consent_analytics" = EXCLUDED."consent_analytics",
          "consent_marketing" = EXCLUDED."consent_marketing",
          "consent_version" = COALESCE(EXCLUDED."consent_version", "analytics_visitors"."consent_version"),
          "consent_updated_at" = now(),
          "last_seen_at" = now(),
          "updated_at" = now();`,
        [
          input.visitorId,
          input.customerId || null,
          input.gaClientId || null,
          Boolean(input.consentAnalytics),
          Boolean(input.consentMarketing),
          input.consentVersion || null,
        ]
      );

      // 3. Ensure session exists before checking touch creation
      const existingSess = await client.query<{
        id: string;
        session_attribution_id: string | null;
      }>(
        `SELECT "id", "session_attribution_id" FROM "analytics_sessions" WHERE "id" = $1 LIMIT 1;`,
        [input.sessionId]
      );

      let attributionId: string | null = existingSess.rows[0]?.session_attribution_id || null;
      const shouldRecordTouch =
        !attributionId || input.forceNewSessionTouch || parsed.hasExplicitUtm || parsed.hasClickId;

      if (shouldRecordTouch && !isBot) {
        const attrRes = await client.query<{ id: string }>(
          `INSERT INTO "marketing_attributions" (
            "visitor_id", "session_id", "campaign_registry_id", "touch_classification", "is_direct",
            "resolved_source", "resolved_medium", "resolved_campaign",
            "utm_source", "utm_medium", "utm_campaign", "utm_id", "utm_term", "utm_content",
            "utm_source_platform", "utm_creative_format", "utm_marketing_tactic",
            "click_ids", "landing_url", "landing_path", "referrer_url", "referrer_host",
            "device_category", "country_code"
          ) VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8,
            $9, $10, $11, $12, $13, $14, $15, $16, $17,
            $18::jsonb, $19, $20, $21, $22, $23, $24
          ) RETURNING "id";`,
          [
            input.visitorId,
            input.sessionId,
            campaignRegistryId,
            parsed.classification,
            parsed.isDirect,
            parsed.resolvedSource,
            parsed.resolvedMedium,
            parsed.resolvedCampaign,
            parsed.utm.utm_source,
            parsed.utm.utm_medium,
            parsed.utm.utm_campaign,
            parsed.utm.utm_id,
            parsed.utm.utm_term,
            parsed.utm.utm_content,
            parsed.utm.utm_source_platform,
            parsed.utm.utm_creative_format,
            parsed.utm.utm_marketing_tactic,
            JSON.stringify(parsed.clickIds || {}),
            parsed.landingUrl,
            parsed.landingPath,
            parsed.referrerUrl,
            parsed.referrerHost,
            deviceCategory,
            countryCode,
          ]
        );
        attributionId = attrRes.rows[0]?.id || null;
      }

      // 4. Upsert session row (keeps original session source/medium/campaign intact on SPA navigation unless new UTM touch updates it)
      if (existingSess.rowCount && existingSess.rows[0]) {
        await client.query(
          `UPDATE "analytics_sessions"
           SET "customer_id" = COALESCE($2, "customer_id"),
               "ga_session_id" = COALESCE($3, "ga_session_id"),
               "exit_page" = $4,
               "page_views_count" = "page_views_count" + 1,
               "last_activity_at" = now(),
               "session_attribution_id" = COALESCE($5, "session_attribution_id"),
               "source" = CASE WHEN $6 THEN $7 ELSE "source" END,
               "medium" = CASE WHEN $6 THEN $8 ELSE "medium" END,
               "campaign" = CASE WHEN $6 THEN $9 ELSE "campaign" END
           WHERE "id" = $1;`,
          [
            input.sessionId,
            input.customerId || null,
            input.gaSessionId || null,
            parsed.landingPath,
            attributionId,
            !parsed.isDirect && (parsed.hasExplicitUtm || parsed.hasClickId),
            parsed.resolvedSource,
            parsed.resolvedMedium,
            parsed.resolvedCampaign,
          ]
        );
      } else {
        await client.query(
          `INSERT INTO "analytics_sessions" (
            "id", "visitor_id", "customer_id", "session_attribution_id",
            "source", "medium", "campaign", "entry_page", "exit_page",
            "device_category", "country_code", "ga_session_id", "is_bot"
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
          ON CONFLICT ("id") DO NOTHING;`,
          [
            input.sessionId,
            input.visitorId,
            input.customerId || null,
            attributionId,
            parsed.resolvedSource,
            parsed.resolvedMedium,
            parsed.resolvedCampaign,
            parsed.landingPath,
            parsed.landingPath,
            deviceCategory,
            countryCode,
            input.gaSessionId || null,
            isBot,
          ]
        );
      }

      // 5. Immutable first-touch + non-destructive last non-direct update on visitor
      if (attributionId && !isBot) {
        await client.query(
          `UPDATE "analytics_visitors"
           SET "first_touch_attribution_id" = COALESCE("first_touch_attribution_id", $2),
               "last_non_direct_attribution_id" = CASE
                 WHEN $3 = false THEN $2
                 ELSE COALESCE("last_non_direct_attribution_id", $2)
               END,
               "updated_at" = now()
           WHERE "id" = $1;`,
          [input.visitorId, attributionId, parsed.isDirect]
        );
      }

      const visRow = await client.query<{
        first_touch_attribution_id: string | null;
        last_non_direct_attribution_id: string | null;
      }>(
        `SELECT "first_touch_attribution_id", "last_non_direct_attribution_id"
         FROM "analytics_visitors" WHERE "id" = $1;`,
        [input.visitorId]
      );

      await client.query('COMMIT');
      return {
        visitorId: input.visitorId,
        sessionId: input.sessionId,
        attributionId,
        firstTouchAttributionId: visRow.rows[0]?.first_touch_attribution_id || null,
        lastNonDirectAttributionId: visRow.rows[0]?.last_non_direct_attribution_id || null,
        parsedTouch: parsed,
      };
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      throw err;
    } finally {
      client.release();
    }
  }

  static async recordEvents(events: CollectEventInput[], pool: Pool = getAnalyticsPool()): Promise<number> {
    if (!events.length) return 0;
    await ensureAnalyticsSchema(pool);

    let inserted = 0;
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      for (const ev of events.slice(0, 25)) {
        const cleanMeta = { ...(ev.metadata || {}) };
        for (const key of ['email', 'phone', 'mobile', 'password', 'otp', 'signature', 'address']) {
          delete cleanMeta[key];
        }

        const res = await client.query(
          `INSERT INTO "analytics_events" (
            "event_idempotency_key", "event_name", "visitor_id", "session_id",
            "customer_id", "cart_id", "order_id", "product_id", "category_handle",
            "page_path", "metadata"
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb)
          ON CONFLICT ("event_idempotency_key") WHERE "event_idempotency_key" IS NOT NULL DO NOTHING;`,
          [
            ev.eventIdempotencyKey || null,
            ev.eventName.slice(0, 64),
            ev.visitorId,
            ev.sessionId,
            ev.customerId || null,
            ev.cartId || null,
            ev.orderId || null,
            ev.productId || null,
            ev.categoryHandle || null,
            (ev.pagePath || '/').slice(0, 512),
            JSON.stringify(cleanMeta),
          ]
        );
        inserted += res.rowCount || 0;
      }
      await client.query('COMMIT');
      return inserted;
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      throw err;
    } finally {
      client.release();
    }
  }

  static async withdrawVisitorConsent(
    visitorId: string,
    consent: { analytics: boolean; marketing: boolean; version?: string },
    pool: Pool = getAnalyticsPool()
  ): Promise<void> {
    await ensureAnalyticsSchema(pool);
    await pool.query(
      `UPDATE "analytics_visitors"
       SET "consent_analytics" = $2,
           "consent_marketing" = $3,
           "consent_version" = COALESCE($4, "consent_version"),
           "consent_updated_at" = now(),
           "updated_at" = now()
       WHERE "id" = $1;`,
      [visitorId, Boolean(consent.analytics), Boolean(consent.marketing), consent.version || null]
    );
  }

  static async linkCustomerRegistration(
    input: {
      customerId: string;
      visitorId?: string | null;
      sessionId?: string | null;
      isNewRegistration?: boolean;
    },
    pool: Pool = getAnalyticsPool()
  ): Promise<void> {
    await ensureAnalyticsSchema(pool);
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      let firstTouch: string | null = null;
      let lastTouch: string | null = null;
      let sessTouch: string | null = null;

      if (input.visitorId) {
        const vRes = await client.query<{
          first_touch_attribution_id: string | null;
          last_non_direct_attribution_id: string | null;
        }>(
          `SELECT "first_touch_attribution_id", "last_non_direct_attribution_id"
           FROM "analytics_visitors" WHERE "id" = $1 LIMIT 1;`,
          [input.visitorId]
        );
        firstTouch = vRes.rows[0]?.first_touch_attribution_id || null;
        lastTouch = vRes.rows[0]?.last_non_direct_attribution_id || null;
      }

      if (input.sessionId) {
        const sRes = await client.query<{ session_attribution_id: string | null }>(
          `SELECT "session_attribution_id" FROM "analytics_sessions" WHERE "id" = $1 LIMIT 1;`,
          [input.sessionId]
        );
        sessTouch = sRes.rows[0]?.session_attribution_id || null;
        await client.query(
          `UPDATE "analytics_sessions" SET "customer_id" = COALESCE("customer_id", $2) WHERE "id" = $1;`,
          [input.sessionId, input.customerId]
        );
      }

      await client.query(
        `INSERT INTO "analytics_customer_attributions" (
          "customer_id", "first_visitor_id", "first_touch_attribution_id",
          "last_non_direct_attribution_id", "registration_session_attribution_id"
        ) VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT ("customer_id") DO UPDATE SET
          "last_non_direct_attribution_id" = COALESCE(
            EXCLUDED."last_non_direct_attribution_id",
            "analytics_customer_attributions"."last_non_direct_attribution_id"
          ),
          "updated_at" = now();`,
        [input.customerId, input.visitorId || null, firstTouch, lastTouch || firstTouch, sessTouch]
      );

      if (input.visitorId) {
        await client.query(
          `UPDATE "analytics_visitors"
           SET "first_customer_id" = COALESCE("first_customer_id", $2), "updated_at" = now()
           WHERE "id" = $1;`,
          [input.visitorId, input.customerId]
        );
      }

      if (input.visitorId && input.sessionId) {
        await client.query(
          `INSERT INTO "analytics_events" (
            "event_name", "visitor_id", "session_id", "customer_id", "page_path"
          ) VALUES ($1, $2, $3, $4, '/auth');`,
          [input.isNewRegistration ? 'sign_up' : 'login', input.visitorId, input.sessionId, input.customerId]
        );
      }

      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      throw err;
    } finally {
      client.release();
    }
  }

  static async linkCartAttribution(
    input: {
      cartId: string;
      visitorId?: string | null;
      sessionId?: string | null;
      customerId?: string | null;
      sourceCartId?: string | null;
    },
    pool: Pool = getAnalyticsPool()
  ): Promise<void> {
    await ensureAnalyticsSchema(pool);
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      let firstTouch: string | null = null;
      let lastTouch: string | null = null;
      let sessTouch: string | null = null;

      if (input.sourceCartId && input.sourceCartId !== input.cartId) {
        const src = await client.query<{
          visitor_id: string | null;
          session_id: string | null;
          first_touch_attribution_id: string | null;
          last_non_direct_attribution_id: string | null;
          cart_session_attribution_id: string | null;
        }>(
          `SELECT "visitor_id", "session_id", "first_touch_attribution_id",
                  "last_non_direct_attribution_id", "cart_session_attribution_id"
           FROM "analytics_cart_attributions" WHERE "cart_id" = $1 LIMIT 1;`,
          [input.sourceCartId]
        );
        if (src.rows[0]) {
          firstTouch = src.rows[0].first_touch_attribution_id;
          lastTouch = src.rows[0].last_non_direct_attribution_id;
          sessTouch = src.rows[0].cart_session_attribution_id;
          input.visitorId = input.visitorId || src.rows[0].visitor_id;
          input.sessionId = input.sessionId || src.rows[0].session_id;
        }
      }

      if (!firstTouch && input.visitorId) {
        const v = await client.query<{
          first_touch_attribution_id: string | null;
          last_non_direct_attribution_id: string | null;
        }>(
          `SELECT "first_touch_attribution_id", "last_non_direct_attribution_id"
           FROM "analytics_visitors" WHERE "id" = $1 LIMIT 1;`,
          [input.visitorId]
        );
        firstTouch = v.rows[0]?.first_touch_attribution_id || null;
        lastTouch = v.rows[0]?.last_non_direct_attribution_id || null;
      }

      if (!sessTouch && input.sessionId) {
        const s = await client.query<{ session_attribution_id: string | null }>(
          `SELECT "session_attribution_id" FROM "analytics_sessions" WHERE "id" = $1 LIMIT 1;`,
          [input.sessionId]
        );
        sessTouch = s.rows[0]?.session_attribution_id || null;
      }

      await client.query(
        `INSERT INTO "analytics_cart_attributions" (
          "cart_id", "visitor_id", "session_id", "customer_id",
          "first_touch_attribution_id", "last_non_direct_attribution_id", "cart_session_attribution_id"
        ) VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT ("cart_id") DO UPDATE SET
          "customer_id" = COALESCE(EXCLUDED."customer_id", "analytics_cart_attributions"."customer_id"),
          "last_non_direct_attribution_id" = COALESCE(
            EXCLUDED."last_non_direct_attribution_id",
            "analytics_cart_attributions"."last_non_direct_attribution_id"
          ),
          "first_touch_attribution_id" = COALESCE(
            "analytics_cart_attributions"."first_touch_attribution_id",
            EXCLUDED."first_touch_attribution_id"
          ),
          "updated_at" = now();`,
        [
          input.cartId,
          input.visitorId || null,
          input.sessionId || null,
          input.customerId || null,
          firstTouch,
          lastTouch || firstTouch,
          sessTouch,
        ]
      );

      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      throw err;
    } finally {
      client.release();
    }
  }

  static async recordLead(
    input: RecordLeadInput,
    pool: Pool = getAnalyticsPool()
  ): Promise<{ leadId: string; firstTouchAttributionId: string | null; lastTouchAttributionId: string | null }> {
    await ensureAnalyticsSchema(pool);
    const { contactHash, contactDomain } = hashContactIdentifier(input.email || input.phone);

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      let firstTouch: string | null = null;
      let lastTouch: string | null = null;
      let sessTouch: string | null = null;

      if (input.visitorId) {
        const v = await client.query<{
          first_touch_attribution_id: string | null;
          last_non_direct_attribution_id: string | null;
        }>(
          `SELECT "first_touch_attribution_id", "last_non_direct_attribution_id"
           FROM "analytics_visitors" WHERE "id" = $1 LIMIT 1;`,
          [input.visitorId]
        );
        firstTouch = v.rows[0]?.first_touch_attribution_id || null;
        lastTouch = v.rows[0]?.last_non_direct_attribution_id || null;
      }

      if (input.sessionId) {
        const s = await client.query<{ session_attribution_id: string | null }>(
          `SELECT "session_attribution_id" FROM "analytics_sessions" WHERE "id" = $1 LIMIT 1;`,
          [input.sessionId]
        );
        sessTouch = s.rows[0]?.session_attribution_id || null;
      }

      if (!firstTouch && input.customerId) {
        const c = await client.query<{
          first_touch_attribution_id: string | null;
          last_non_direct_attribution_id: string | null;
        }>(
          `SELECT "first_touch_attribution_id", "last_non_direct_attribution_id"
           FROM "analytics_customer_attributions" WHERE "customer_id" = $1 LIMIT 1;`,
          [input.customerId]
        );
        firstTouch = c.rows[0]?.first_touch_attribution_id || null;
        lastTouch = c.rows[0]?.last_non_direct_attribution_id || null;
      }

      const leadRes = await client.query<{ id: string }>(
        `INSERT INTO "analytics_leads" (
          "lead_type", "status", "marketing_opt_in", "visitor_id", "session_id", "customer_id",
          "contact_hash", "contact_domain", "lead_name", "landing_path",
          "first_touch_attribution_id", "last_non_direct_attribution_id", "conversion_session_attribution_id",
          "metadata"
        ) VALUES ($1, 'new', $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13::jsonb)
        RETURNING "id";`,
        [
          input.leadType,
          Boolean(input.marketingOptIn),
          input.visitorId || null,
          input.sessionId || null,
          input.customerId || null,
          contactHash,
          contactDomain,
          input.name ? input.name.trim().slice(0, 120) : null,
          (input.landingUrl || '/').slice(0, 512),
          firstTouch,
          lastTouch || firstTouch,
          sessTouch,
          JSON.stringify(input.metadata || {}),
        ]
      );

      const leadId = leadRes.rows[0].id;
      await client.query(
        `INSERT INTO "analytics_conversion_attributions" (
          "conversion_key", "conversion_type", "lead_id", "customer_id", "visitor_id", "session_id",
          "conversion_status", "revenue_inr", "currency",
          "first_touch_attribution_id", "last_non_direct_attribution_id", "conversion_session_attribution_id"
        ) VALUES ($1, $2, $3, $4, $5, $6, 'captured', 0, 'INR', $7, $8, $9)
        ON CONFLICT ("conversion_key") DO NOTHING;`,
        [
          `lead:${leadId}`,
          input.leadType,
          leadId,
          input.customerId || null,
          input.visitorId || null,
          input.sessionId || null,
          firstTouch,
          lastTouch || firstTouch,
          sessTouch,
        ]
      );

      await client.query('COMMIT');
      return {
        leadId,
        firstTouchAttributionId: firstTouch,
        lastTouchAttributionId: lastTouch || firstTouch,
      };
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Records an authoritative order conversion and enqueues the durable GA4 purchase outbox atomically.
   */
  static async recordOrderConversion(
    input: RecordConversionInput,
    pool: Pool = getAnalyticsPool()
  ): Promise<{ recorded: boolean; outboxQueued: boolean; idempotencyKey: string }> {
    await ensureAnalyticsSchema(pool);
    const conversionKey = `order:${input.orderId}`;

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      let visitorId = input.visitorId || null;
      let sessionId = input.sessionId || null;
      let gaClientId = input.gaClientId || null;
      let gaSessionId = input.gaSessionId || null;
      let consentAnalytics = false;
      let firstTouch: string | null = null;
      let lastTouch: string | null = null;
      let sessTouch: string | null = null;

      if (input.cartId) {
        const cartRow = await client.query<{
          visitor_id: string | null;
          session_id: string | null;
          first_touch_attribution_id: string | null;
          last_non_direct_attribution_id: string | null;
          cart_session_attribution_id: string | null;
        }>(
          `SELECT "visitor_id", "session_id", "first_touch_attribution_id",
                  "last_non_direct_attribution_id", "cart_session_attribution_id"
           FROM "analytics_cart_attributions" WHERE "cart_id" = $1 LIMIT 1;`,
          [input.cartId]
        );
        if (cartRow.rows[0]) {
          visitorId = visitorId || cartRow.rows[0].visitor_id;
          sessionId = sessionId || cartRow.rows[0].session_id;
          firstTouch = cartRow.rows[0].first_touch_attribution_id;
          lastTouch = cartRow.rows[0].last_non_direct_attribution_id;
          sessTouch = cartRow.rows[0].cart_session_attribution_id;
        }
      }

      if (visitorId) {
        const visRow = await client.query<{
          first_touch_attribution_id: string | null;
          last_non_direct_attribution_id: string | null;
          ga_client_id: string | null;
          consent_analytics: boolean;
        }>(
          `SELECT "first_touch_attribution_id", "last_non_direct_attribution_id", "ga_client_id", "consent_analytics"
           FROM "analytics_visitors" WHERE "id" = $1 LIMIT 1;`,
          [visitorId]
        );
        if (visRow.rows[0]) {
          firstTouch = firstTouch || visRow.rows[0].first_touch_attribution_id;
          lastTouch = lastTouch || visRow.rows[0].last_non_direct_attribution_id;
          gaClientId = gaClientId || visRow.rows[0].ga_client_id;
          consentAnalytics = visRow.rows[0].consent_analytics;
        }
      }

      if (input.customerId) {
        const custRow = await client.query<{
          first_visitor_id: string | null;
          first_touch_attribution_id: string | null;
          last_non_direct_attribution_id: string | null;
        }>(
          `SELECT "first_visitor_id", "first_touch_attribution_id", "last_non_direct_attribution_id"
           FROM "analytics_customer_attributions" WHERE "customer_id" = $1 LIMIT 1;`,
          [input.customerId]
        );
        if (custRow.rows[0]) {
          visitorId = visitorId || custRow.rows[0].first_visitor_id;
          firstTouch = custRow.rows[0].first_touch_attribution_id || firstTouch;
          lastTouch = lastTouch || custRow.rows[0].last_non_direct_attribution_id;
        }
      }

      if (sessionId) {
        const sessRow = await client.query<{
          session_attribution_id: string | null;
          ga_session_id: string | null;
        }>(
          `SELECT "session_attribution_id", "ga_session_id" FROM "analytics_sessions" WHERE "id" = $1 LIMIT 1;`,
          [sessionId]
        );
        if (sessRow.rows[0]) {
          sessTouch = sessTouch || sessRow.rows[0].session_attribution_id;
          gaSessionId = gaSessionId || sessRow.rows[0].ga_session_id;
        }
      }

      const convRes = await client.query(
        `INSERT INTO "analytics_conversion_attributions" (
          "conversion_key", "conversion_type", "order_id", "order_source", "cart_id", "customer_id",
          "visitor_id", "session_id", "payment_provider", "payment_status", "conversion_status",
          "revenue_inr", "currency",
          "first_touch_attribution_id", "last_non_direct_attribution_id", "conversion_session_attribution_id",
          "line_items_summary"
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'INR', $13, $14, $15, $16::jsonb)
        ON CONFLICT ("conversion_key") DO NOTHING;`,
        [
          conversionKey,
          input.paymentProvider === 'system_manual' ? 'order_cod' : 'order_paid',
          input.orderId,
          input.orderSource,
          input.cartId || null,
          input.customerId || null,
          visitorId,
          sessionId,
          input.paymentProvider,
          input.paymentStatus,
          input.conversionStatus,
          Number(input.revenueInr.toFixed(2)),
          firstTouch,
          lastTouch || firstTouch,
          sessTouch || lastTouch || firstTouch,
          JSON.stringify(input.items || []),
        ]
      );

      let outboxQueued = false;
      const shouldQueueGa4 =
        (convRes.rowCount || 0) > 0 &&
        (input.conversionStatus === 'paid' || input.conversionStatus === 'cod_confirmed') &&
        (input.enforceConsentForGa4 === false || consentAnalytics === true);

      if (shouldQueueGa4) {
        const queuedId = await enqueueGa4PurchaseOutbox(client, {
          orderId: input.orderId,
          visitorId,
          customerId: input.customerId || null,
          gaClientId,
          gaSessionId,
          currency: 'INR',
          revenueInr: input.revenueInr,
          shippingInr: input.shippingInr,
          taxInr: input.taxInr,
          paymentType: input.paymentProvider === 'system_manual' ? 'cod' : 'razorpay',
          items: (input.items || []).map((item) => ({
            item_id: item.productId,
            item_name: item.title,
            price: item.priceInr,
            quantity: item.quantity,
          })),
        });
        outboxQueued = Boolean(queuedId);
      }

      await client.query('COMMIT');

      if (outboxQueued) {
        // Non-blocking immediate best-effort flush; durable row stays in Postgres on failure
        void processGa4OutboxBatch(pool, { limit: 10 }).catch(() => {});
      }

      return {
        recorded: (convRes.rowCount || 0) > 0,
        outboxQueued,
        idempotencyKey: conversionKey,
      };
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      throw err;
    } finally {
      client.release();
    }
  }

  static async updateOrderConversionStatus(
    orderId: string,
    conversionStatus: 'canceled' | 'refunded' | 'paid' | 'cod_confirmed',
    paymentStatus?: string,
    pool: Pool = getAnalyticsPool()
  ): Promise<number> {
    await ensureAnalyticsSchema(pool);
    const res = await pool.query(
      `UPDATE "analytics_conversion_attributions"
       SET "conversion_status" = $2,
           "payment_status" = COALESCE($3, "payment_status"),
           "updated_at" = now()
       WHERE "order_id" = $1;`,
      [orderId, conversionStatus, paymentStatus || null]
    );
    return res.rowCount || 0;
  }

  static async queryOverview(days = 30, pool: Pool = getAnalyticsPool()): Promise<AnalyticsOverviewDto> {
    await ensureAnalyticsSchema(pool);
    const rangeDays = Math.min(Math.max(Math.floor(days), 1), 365);

    const [
      visSessRes,
      custRes,
      eventsRes,
      leadsRes,
      convRes,
      outboxRes,
      retentionRes,
    ] = await Promise.all([
      pool.query(
        `SELECT
           COUNT(DISTINCT "visitor_id")::int AS unique_visitors,
           COUNT(*)::int AS total_sessions
         FROM "analytics_sessions"
         WHERE "is_bot" = false
           AND "started_at" >= now() - ($1 || ' days')::interval;`,
        [String(rangeDays)]
      ),
      pool.query(
        `SELECT
           COUNT(*) FILTER (WHERE "registered_at" >= now() - ($1 || ' days')::interval)::int AS new_customers,
           COUNT(*) FILTER (WHERE "registered_at" < now() - ($1 || ' days')::interval)::int AS returning_customers
         FROM "analytics_customer_attributions";`,
        [String(rangeDays)]
      ),
      pool.query(
        `SELECT
           COUNT(*) FILTER (WHERE "event_name" = 'add_to_cart')::int AS atc_count,
           COUNT(*) FILTER (WHERE "event_name" = 'begin_checkout')::int AS checkout_count
         FROM "analytics_events"
         WHERE "occurred_at" >= now() - ($1 || ' days')::interval;`,
        [String(rangeDays)]
      ),
      pool.query(
        `SELECT
           COUNT(*) FILTER (WHERE "lead_type" = 'newsletter_subscription')::int AS newsletter_count,
           COUNT(*) FILTER (WHERE "lead_type" <> 'newsletter_subscription')::int AS sales_leads_count
         FROM "analytics_leads"
         WHERE "created_at" >= now() - ($1 || ' days')::interval;`,
        [String(rangeDays)]
      ),
      pool.query(
        `SELECT
           COUNT(*) FILTER (WHERE "conversion_type" IN ('order_paid', 'order_cod'))::int AS total_orders,
           COUNT(*) FILTER (WHERE "conversion_status" = 'paid')::int AS paid_orders,
           COUNT(*) FILTER (WHERE "conversion_status" = 'cod_confirmed')::int AS cod_orders,
           COUNT(*) FILTER (WHERE "conversion_status" IN ('canceled', 'refunded'))::int AS canceled_orders,
           COALESCE(SUM("revenue_inr") FILTER (WHERE "conversion_status" IN ('paid', 'cod_confirmed')), 0)::float8 AS gross_rev,
           COALESCE(SUM("revenue_inr") FILTER (WHERE "conversion_status" = 'paid'), 0)::float8 AS paid_rev,
           COALESCE(SUM("revenue_inr") FILTER (WHERE "conversion_status" = 'cod_confirmed'), 0)::float8 AS cod_rev
         FROM "analytics_conversion_attributions"
         WHERE "converted_at" >= now() - ($1 || ' days')::interval;`,
        [String(rangeDays)]
      ),
      pool.query(
        `SELECT
           COUNT(*) FILTER (WHERE "status" = 'PENDING')::int AS pending_count,
           COUNT(*) FILTER (WHERE "status" = 'SENT')::int AS sent_count,
           COUNT(*) FILTER (WHERE "status" = 'FAILED_RETRY')::int AS failed_retry_count,
           COUNT(*) FILTER (WHERE "status" = 'DEAD_LETTER')::int AS dead_letter_count
         FROM "analytics_ga4_outbox";`
      ),
      pool.query(
        `SELECT
           (
             (SELECT COUNT(*) FROM "analytics_events" WHERE "occurred_at" < now() - interval '30 days' AND "archive_batch_id" IS NULL) +
             (SELECT COUNT(*) FROM "analytics_sessions" WHERE "started_at" < now() - interval '30 days' AND "archive_batch_id" IS NULL)
           )::int AS eligible_count,
           (
             SELECT COUNT(*)::int FROM "analytics_archive_batches"
             WHERE "status" IN ('READY_FOR_DOWNLOAD', 'DOWNLOADED_PENDING_CONFIRM')
           ) AS pending_batches;`
      ),
    ]);

    const vs = visSessRes.rows[0] || { unique_visitors: 0, total_sessions: 0 };
    const cu = custRes.rows[0] || { new_customers: 0, returning_customers: 0 };
    const ev = eventsRes.rows[0] || { atc_count: 0, checkout_count: 0 };
    const ld = leadsRes.rows[0] || { newsletter_count: 0, sales_leads_count: 0 };
    const cv = convRes.rows[0] || {
      total_orders: 0,
      paid_orders: 0,
      cod_orders: 0,
      canceled_orders: 0,
      gross_rev: 0,
      paid_rev: 0,
      cod_rev: 0,
    };
    const ob = outboxRes.rows[0] || {
      pending_count: 0,
      sent_count: 0,
      failed_retry_count: 0,
      dead_letter_count: 0,
    };
    const rt = retentionRes.rows[0] || { eligible_count: 0, pending_batches: 0 };

    const confirmedPurchases = cv.paid_orders + cv.cod_orders;
    const totalSessions = vs.total_sessions || 0;
    const aov = confirmedPurchases > 0 ? Number((cv.gross_rev / confirmedPurchases).toFixed(2)) : 0;
    const convRate = totalSessions > 0 ? Number(((confirmedPurchases / totalSessions) * 100).toFixed(2)) : 0;
    const cartAbandon =
      ev.atc_count > 0
        ? Number((Math.max(0, (ev.atc_count - confirmedPurchases) / ev.atc_count) * 100).toFixed(2))
        : 0;

    const end = new Date();
    const start = new Date(Date.now() - rangeDays * 86400000);

    return {
      rangeDays,
      startDate: start.toISOString(),
      endDate: end.toISOString(),
      visitors: {
        totalVisitors: vs.unique_visitors,
        uniqueVisitors: vs.unique_visitors,
        sessions: totalSessions,
        newCustomers: cu.new_customers,
        returningCustomers: cu.returning_customers,
      },
      funnel: {
        leadsGenerated: ld.sales_leads_count,
        newsletterSubscribers: ld.newsletter_count,
        addToCartEvents: ev.atc_count,
        checkoutInitiations: ev.checkout_count,
        totalOrders: cv.total_orders,
        confirmedPurchases,
        codOrders: cv.cod_orders,
        canceledOrRefundedOrders: cv.canceled_orders,
      },
      revenue: {
        grossRevenueInr: Number(cv.gross_rev.toFixed(2)),
        confirmedRevenueInr: Number(cv.paid_rev.toFixed(2)),
        codPendingRevenueInr: Number(cv.cod_rev.toFixed(2)),
        averageOrderValueInr: aov,
        conversionRatePct: convRate,
        cartAbandonmentRatePct: cartAbandon,
      },
      ga4Outbox: {
        pendingCount: ob.pending_count,
        sentCount: ob.sent_count,
        failedRetryCount: ob.failed_retry_count,
        deadLetterCount: ob.dead_letter_count,
      },
      retention: {
        hotWindowDays: 30,
        eligibleForArchiveCount: rt.eligible_count,
        pendingDownloadBatches: rt.pending_batches,
      },
    };
  }

  static async queryAcquisition(
    days = 30,
    pool: Pool = getAnalyticsPool()
  ): Promise<AnalyticsAcquisitionRowDto[]> {
    await ensureAnalyticsSchema(pool);
    const rangeDays = Math.min(Math.max(Math.floor(days), 1), 365);
    const res = await pool.query(
      `WITH sess AS (
        SELECT
          s."id",
          s."visitor_id",
          COALESCE(ma."resolved_source", s."source", '(direct)') AS source,
          COALESCE(ma."resolved_medium", s."medium", '(none)') AS medium,
          COALESCE(ma."resolved_campaign", s."campaign", '(none)') AS campaign,
          COALESCE(ma."utm_source_platform", '(none)') AS source_platform,
          COALESCE(ma."utm_content", '(none)') AS content,
          COALESCE(ma."utm_marketing_tactic", '(none)') AS tactic,
          s."device_category",
          s."country_code"
        FROM "analytics_sessions" s
        LEFT JOIN "marketing_attributions" ma ON ma."id" = s."session_attribution_id"
        WHERE s."is_bot" = false
          AND s."started_at" >= now() - ($1 || ' days')::interval
      ),
      conv AS (
        SELECT
          c."session_id",
          COUNT(*) FILTER (WHERE c."conversion_status" IN ('paid', 'cod_confirmed'))::int AS orders_count,
          COALESCE(SUM(c."revenue_inr") FILTER (WHERE c."conversion_status" IN ('paid', 'cod_confirmed')), 0)::float8 AS revenue_inr,
          COUNT(*) FILTER (WHERE c."lead_id" IS NOT NULL)::int AS leads_count
        FROM "analytics_conversion_attributions" c
        WHERE c."converted_at" >= now() - ($1 || ' days')::interval
        GROUP BY c."session_id"
      )
      SELECT
        sess.source,
        sess.medium,
        sess.campaign,
        sess.source_platform,
        sess.content,
        sess.tactic,
        sess.device_category,
        sess.country_code,
        COUNT(DISTINCT sess."visitor_id")::int AS visitors,
        COUNT(*)::int AS sessions,
        COALESCE(SUM(conv.leads_count), 0)::int AS leads,
        COALESCE(SUM(conv.orders_count), 0)::int AS orders,
        COALESCE(SUM(conv.revenue_inr), 0)::float8 AS revenue_inr
      FROM sess
      LEFT JOIN conv ON conv."session_id" = sess."id"
      GROUP BY sess.source, sess.medium, sess.campaign, sess.source_platform, sess.content, sess.tactic, sess.device_category, sess.country_code
      ORDER BY sessions DESC, revenue_inr DESC
      LIMIT 100;`,
      [String(rangeDays)]
    );

    return res.rows.map((r) => ({
      source: r.source,
      medium: r.medium,
      campaign: r.campaign,
      sourcePlatform: r.source_platform,
      content: r.content,
      tactic: r.tactic,
      deviceCategory: r.device_category,
      countryCode: r.country_code,
      visitors: r.visitors,
      sessions: r.sessions,
      leads: r.leads,
      registrations: 0,
      orders: r.orders,
      confirmedRevenueInr: Number((r.revenue_inr || 0).toFixed(2)),
      conversionRatePct: r.sessions > 0 ? Number(((r.orders / r.sessions) * 100).toFixed(2)) : 0,
    }));
  }

  static async queryCampaigns(days = 30, pool: Pool = getAnalyticsPool()): Promise<AnalyticsCampaignRowDto[]> {
    await ensureAnalyticsSchema(pool);
    const rangeDays = Math.min(Math.max(Math.floor(days), 1), 365);

    const res = await pool.query(
      `WITH sess AS (
        SELECT
          COALESCE(s."campaign", '(none)') AS campaign_name,
          s."source",
          s."medium",
          s."id" AS session_id,
          s."visitor_id"
        FROM "analytics_sessions" s
        WHERE s."is_bot" = false
          AND s."campaign" IS NOT NULL
          AND s."started_at" >= now() - ($1 || ' days')::interval
      )
      SELECT
        COALESCE(mc."utm_id", mc."id"::text, sess.campaign_name) AS campaign_id,
        sess.campaign_name,
        sess.source,
        sess.medium,
        mc."ad_spend_inr"::float8 AS ad_spend_inr,
        COUNT(DISTINCT sess.visitor_id)::int AS visitors,
        COUNT(DISTINCT sess.session_id)::int AS sessions,
        COUNT(DISTINCT l."id") FILTER (WHERE l."lead_type" <> 'newsletter_subscription')::int AS leads,
        COUNT(DISTINCT l."id") FILTER (WHERE l."lead_type" = 'newsletter_subscription')::int AS newsletter_subs,
        COUNT(DISTINCT cust."customer_id")::int AS registered_customers,
        COUNT(DISTINCT ev."id") FILTER (WHERE ev."event_name" = 'add_to_cart')::int AS add_to_cart_count,
        COUNT(DISTINCT ev."id") FILTER (WHERE ev."event_name" = 'begin_checkout')::int AS checkout_count,
        COUNT(DISTINCT conv."id") FILTER (WHERE conv."conversion_status" IN ('paid', 'cod_confirmed'))::int AS confirmed_orders,
        COALESCE(SUM(DISTINCT conv."revenue_inr") FILTER (WHERE conv."conversion_status" IN ('paid', 'cod_confirmed')), 0)::float8 AS revenue_inr
      FROM sess
      LEFT JOIN "marketing_campaigns" mc
        ON mc."source" = sess.source AND mc."medium" = sess.medium AND mc."campaign_name" = sess.campaign_name
      LEFT JOIN "analytics_leads" l ON l."session_id" = sess.session_id
      LEFT JOIN "analytics_customer_attributions" cust ON cust."first_visitor_id" = sess.visitor_id
      LEFT JOIN "analytics_events" ev ON ev."session_id" = sess.session_id
      LEFT JOIN "analytics_conversion_attributions" conv ON conv."session_id" = sess.session_id
      GROUP BY campaign_id, sess.campaign_name, sess.source, sess.medium, mc."ad_spend_inr"
      ORDER BY revenue_inr DESC, sessions DESC
      LIMIT 100;`,
      [String(rangeDays)]
    );

    return res.rows.map((r) => {
      const spend = typeof r.ad_spend_inr === 'number' && Number.isFinite(r.ad_spend_inr) ? r.ad_spend_inr : null;
      const rev = Number((r.revenue_inr || 0).toFixed(2));
      const orders = r.confirmed_orders || 0;
      const leads = r.leads || 0;
      return {
        campaignId: r.campaign_id,
        campaignName: r.campaign_name,
        source: r.source,
        medium: r.medium,
        visitors: r.visitors,
        sessions: r.sessions,
        leads,
        newsletterSubscribers: r.newsletter_subs,
        registeredCustomers: r.registered_customers,
        addToCartCount: r.add_to_cart_count,
        checkoutInitiations: r.checkout_count,
        confirmedOrders: orders,
        revenueInr: rev,
        averageOrderValueInr: orders > 0 ? Number((rev / orders).toFixed(2)) : 0,
        conversionRatePct: r.sessions > 0 ? Number(((orders / r.sessions) * 100).toFixed(2)) : 0,
        adSpendInr: spend,
        roas: spend && spend > 0 ? Number((rev / spend).toFixed(2)) : null,
        cpaInr: spend && orders > 0 ? Number((spend / orders).toFixed(2)) : null,
        cplInr: spend && leads > 0 ? Number((spend / leads).toFixed(2)) : null,
        spendAvailable: spend !== null,
      };
    });
  }

  static async queryLandingPages(days = 30, pool: Pool = getAnalyticsPool()): Promise<AnalyticsLandingPageRowDto[]> {
    await ensureAnalyticsSchema(pool);
    const rangeDays = Math.min(Math.max(Math.floor(days), 1), 365);

    const res = await pool.query(
      `SELECT
        s."entry_page" AS landing_path,
        COUNT(DISTINCT s."visitor_id")::int AS visitors,
        COUNT(*)::int AS sessions,
        COUNT(DISTINCT l."id") FILTER (WHERE l."lead_type" <> 'newsletter_subscription')::int AS leads,
        COUNT(DISTINCT c."id") FILTER (WHERE c."conversion_status" IN ('paid', 'cod_confirmed'))::int AS orders,
        COALESCE(SUM(c."revenue_inr") FILTER (WHERE c."conversion_status" IN ('paid', 'cod_confirmed')), 0)::float8 AS revenue_inr
      FROM "analytics_sessions" s
      LEFT JOIN "analytics_leads" l ON l."session_id" = s."id"
      LEFT JOIN "analytics_conversion_attributions" c ON c."session_id" = s."id"
      WHERE s."is_bot" = false
        AND s."started_at" >= now() - ($1 || ' days')::interval
      GROUP BY s."entry_page"
      ORDER BY sessions DESC
      LIMIT 50;`,
      [String(rangeDays)]
    );

    return res.rows.map((r) => {
      const convRate = r.sessions > 0 ? Number(((r.orders / r.sessions) * 100).toFixed(2)) : 0;
      return {
        landingPath: r.landing_path || '/',
        visitors: r.visitors,
        sessions: r.sessions,
        leads: r.leads,
        orders: r.orders,
        revenueInr: Number((r.revenue_inr || 0).toFixed(2)),
        conversionRatePct: convRate,
        isHighTrafficLowConversion: r.sessions >= 20 && convRate < 1.0,
      };
    });
  }

  static async queryConversions(days = 30, pool: Pool = getAnalyticsPool()): Promise<AnalyticsConversionRowDto[]> {
    await ensureAnalyticsSchema(pool);
    const rangeDays = Math.min(Math.max(Math.floor(days), 1), 365);

    const res = await pool.query(
      `SELECT
        c."id"::text,
        c."conversion_type",
        c."order_id",
        c."order_source",
        c."lead_id"::text,
        c."customer_id",
        c."payment_provider",
        c."payment_status",
        c."conversion_status",
        c."revenue_inr"::float8,
        c."currency",
        c."converted_at",
        COALESCE(ft."resolved_source", '(direct)') AS ft_source,
        COALESCE(ft."resolved_medium", '(none)') AS ft_medium,
        COALESCE(ft."resolved_campaign", '(none)') AS ft_campaign,
        COALESCE(lt."resolved_source", '(direct)') AS lt_source,
        COALESCE(lt."resolved_medium", '(none)') AS lt_medium,
        COALESCE(lt."resolved_campaign", '(none)') AS lt_campaign,
        COALESCE(st."resolved_source", '(direct)') AS st_source,
        COALESCE(st."resolved_medium", '(none)') AS st_medium,
        COALESCE(st."resolved_campaign", '(none)') AS st_campaign
      FROM "analytics_conversion_attributions" c
      LEFT JOIN "marketing_attributions" ft ON ft."id" = c."first_touch_attribution_id"
      LEFT JOIN "marketing_attributions" lt ON lt."id" = c."last_non_direct_attribution_id"
      LEFT JOIN "marketing_attributions" st ON st."id" = c."conversion_session_attribution_id"
      WHERE c."converted_at" >= now() - ($1 || ' days')::interval
      ORDER BY c."converted_at" DESC
      LIMIT 100;`,
      [String(rangeDays)]
    );

    return res.rows.map((r) => ({
      id: r.id,
      conversionType: r.conversion_type,
      orderId: r.order_id,
      orderSource: r.order_source,
      leadId: r.lead_id,
      customerId: r.customer_id,
      paymentProvider: r.payment_provider,
      paymentStatus: r.payment_status,
      conversionStatus: r.conversion_status,
      revenueInr: Number((r.revenue_inr || 0).toFixed(2)),
      currency: 'INR',
      firstTouchSource: r.ft_source,
      firstTouchMedium: r.ft_medium,
      firstTouchCampaign: r.ft_campaign,
      lastTouchSource: r.lt_source,
      lastTouchMedium: r.lt_medium,
      lastTouchCampaign: r.lt_campaign,
      sessionSource: r.st_source,
      sessionMedium: r.st_medium,
      sessionCampaign: r.st_campaign,
      convertedAt: new Date(r.converted_at).toISOString(),
    }));
  }

  /**
   * Stage 1 of 1-month retention: Rolls up stats into analytics_daily_rollups, stamps rows older than
   * retentionDays with batch ID, generates multi-sheet .xlsx workbook + SHA-256 checksum without deleting DB rows yet.
   */
  static async createRetentionArchiveBatch(
    options?: { retentionDays?: number; archiveDir?: string },
    pool: Pool = getAnalyticsPool()
  ): Promise<ArchiveBatchDto | null> {
    await ensureAnalyticsSchema(pool);
    const retentionDays = Math.max(Math.floor(options?.retentionDays ?? 30), 1);
    const storageDir = options?.archiveDir || getArchiveStorageDir();
    fs.mkdirSync(storageDir, { recursive: true });

    const cutoffDate = new Date(Date.now() - retentionDays * 86400000);
    const cutoffIso = cutoffDate.toISOString().slice(0, 10);
    const batchId = crypto.randomUUID();
    const batchLabel = `ateevra_analytics_before_${cutoffIso}`;
    const fileName = `${batchLabel}_${batchId.slice(0, 8)}.xlsx`;
    const filePath = path.join(storageDir, fileName);

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(`SELECT pg_advisory_xact_lock(hashtext('ateevra_analytics_archive_stage'));`);

      // Rollup summary before purging raw rows so aggregate KPIs are never lost
      const rollupRes = await client.query(
        `INSERT INTO "analytics_daily_rollups" (
          "rollup_date", "source", "medium", "campaign", "landing_path", "device_category",
          "visitors_count", "sessions_count", "page_views_count",
          "confirmed_orders_count", "cod_orders_count", "gross_revenue_inr"
        )
        SELECT
          DATE(s."started_at" AT TIME ZONE 'UTC') AS rollup_date,
          s."source",
          s."medium",
          COALESCE(s."campaign", '(none)') AS campaign,
          LEFT(s."entry_page", 512) AS landing_path,
          s."device_category",
          COUNT(DISTINCT s."visitor_id")::int,
          COUNT(*)::int,
          COALESCE(SUM(s."page_views_count"), 0)::int,
          COUNT(DISTINCT c."id") FILTER (WHERE c."conversion_status" IN ('paid', 'cod_confirmed'))::int,
          COUNT(DISTINCT c."id") FILTER (WHERE c."conversion_status" = 'cod_confirmed')::int,
          COALESCE(SUM(c."revenue_inr") FILTER (WHERE c."conversion_status" IN ('paid', 'cod_confirmed')), 0)::numeric(14,2)
        FROM "analytics_sessions" s
        LEFT JOIN "analytics_conversion_attributions" c ON c."session_id" = s."id"
        WHERE s."started_at" < $1::timestamptz
          AND s."archive_batch_id" IS NULL
          AND s."is_bot" = false
        GROUP BY rollup_date, s."source", s."medium", campaign, landing_path, s."device_category"
        ON CONFLICT ("rollup_date", "source", "medium", "campaign", "landing_path", "device_category")
        DO UPDATE SET
          "visitors_count" = "analytics_daily_rollups"."visitors_count" + EXCLUDED."visitors_count",
          "sessions_count" = "analytics_daily_rollups"."sessions_count" + EXCLUDED."sessions_count",
          "page_views_count" = "analytics_daily_rollups"."page_views_count" + EXCLUDED."page_views_count",
          "confirmed_orders_count" = "analytics_daily_rollups"."confirmed_orders_count" + EXCLUDED."confirmed_orders_count",
          "cod_orders_count" = "analytics_daily_rollups"."cod_orders_count" + EXCLUDED."cod_orders_count",
          "gross_revenue_inr" = "analytics_daily_rollups"."gross_revenue_inr" + EXCLUDED."gross_revenue_inr",
          "updated_at" = now();`,
        [cutoffDate.toISOString()]
      );

      // Stamp rows atomically with this archive batch ID
      const evStamp = await client.query(
        `UPDATE "analytics_events" SET "archive_batch_id" = $1
         WHERE "occurred_at" < $2::timestamptz AND "archive_batch_id" IS NULL
         RETURNING "id", "event_name", "visitor_id", "session_id", "customer_id", "cart_id", "order_id", "product_id", "page_path", "occurred_at";`,
        [batchId, cutoffDate.toISOString()]
      );

      const sessStamp = await client.query(
        `UPDATE "analytics_sessions" SET "archive_batch_id" = $1
         WHERE "started_at" < $2::timestamptz AND "archive_batch_id" IS NULL
         RETURNING "id", "visitor_id", "customer_id", "source", "medium", "campaign", "entry_page", "exit_page", "device_category", "page_views_count", "started_at";`,
        [batchId, cutoffDate.toISOString()]
      );

      const attrStamp = await client.query(
        `UPDATE "marketing_attributions" SET "archive_batch_id" = $1
         WHERE "captured_at" < $2::timestamptz AND "archive_batch_id" IS NULL
           AND "id" NOT IN (
             SELECT "first_touch_attribution_id" FROM "analytics_customer_attributions" WHERE "first_touch_attribution_id" IS NOT NULL
             UNION
             SELECT "first_touch_attribution_id" FROM "analytics_visitors" WHERE "first_touch_attribution_id" IS NOT NULL
             UNION
             SELECT "last_non_direct_attribution_id" FROM "analytics_visitors" WHERE "last_non_direct_attribution_id" IS NOT NULL
           )
         RETURNING "id", "visitor_id", "session_id", "resolved_source", "resolved_medium", "resolved_campaign", "utm_content", "utm_term", "landing_path", "referrer_host", "captured_at";`,
        [batchId, cutoffDate.toISOString()]
      );

      const convStamp = await client.query(
        `UPDATE "analytics_conversion_attributions" SET "archive_batch_id" = $1
         WHERE "converted_at" < $2::timestamptz AND "archive_batch_id" IS NULL
         RETURNING "id", "conversion_type", "order_id", "customer_id", "payment_provider", "conversion_status", "revenue_inr", "currency", "converted_at";`,
        [batchId, cutoffDate.toISOString()]
      );

      const leadsStamp = await client.query(
        `UPDATE "analytics_leads" SET "archive_batch_id" = $1
         WHERE "created_at" < $2::timestamptz AND "archive_batch_id" IS NULL
         RETURNING "id", "lead_type", "status", "marketing_opt_in", "visitor_id", "landing_path", "created_at";`,
        [batchId, cutoffDate.toISOString()]
      );

      const totalRows =
        (evStamp.rowCount || 0) +
        (sessStamp.rowCount || 0) +
        (attrStamp.rowCount || 0) +
        (convStamp.rowCount || 0) +
        (leadsStamp.rowCount || 0);

      if (totalRows === 0) {
        await client.query('ROLLBACK');
        return null;
      }

      const rowCounts = {
        events: evStamp.rowCount || 0,
        sessions: sessStamp.rowCount || 0,
        attributions: attrStamp.rowCount || 0,
        conversions: convStamp.rowCount || 0,
        leads: leadsStamp.rowCount || 0,
        rollupsCreated: rollupRes.rowCount || 0,
      };

      const workbookBuf = buildXlsxWorkbookBuffer([
        {
          name: 'Manifest',
          headers: ['Batch ID', 'Batch Label', 'Cutoff Before UTC', 'Events', 'Sessions', 'Attributions', 'Conversions', 'Leads'],
          rows: [[batchId, batchLabel, cutoffIso, rowCounts.events, rowCounts.sessions, rowCounts.attributions, rowCounts.conversions, rowCounts.leads]],
        },
        {
          name: 'Sessions',
          headers: ['Session ID', 'Visitor ID', 'Customer ID', 'Source', 'Medium', 'Campaign', 'Entry Page', 'Exit Page', 'Device', 'Page Views', 'Started At'],
          rows: sessStamp.rows.map((r) => [
            r.id, r.visitor_id, r.customer_id || '', r.source, r.medium, r.campaign || '', r.entry_page, r.exit_page, r.device_category, r.page_views_count, new Date(r.started_at).toISOString(),
          ]),
        },
        {
          name: 'Events',
          headers: ['Event ID', 'Event Name', 'Visitor ID', 'Session ID', 'Customer ID', 'Cart ID', 'Order ID', 'Product ID', 'Page Path', 'Occurred At'],
          rows: evStamp.rows.map((r) => [
            r.id, r.event_name, r.visitor_id, r.session_id, r.customer_id || '', r.cart_id || '', r.order_id || '', r.product_id || '', r.page_path, new Date(r.occurred_at).toISOString(),
          ]),
        },
        {
          name: 'Attributions',
          headers: ['Attribution ID', 'Visitor ID', 'Session ID', 'Source', 'Medium', 'Campaign', 'Content', 'Term', 'Landing Path', 'Referrer Host', 'Captured At'],
          rows: attrStamp.rows.map((r) => [
            r.id, r.visitor_id, r.session_id, r.resolved_source, r.resolved_medium, r.resolved_campaign || '', r.utm_content || '', r.utm_term || '', r.landing_path, r.referrer_host || '', new Date(r.captured_at).toISOString(),
          ]),
        },
        {
          name: 'Conversions',
          headers: ['Conversion ID', 'Type', 'Order ID', 'Customer ID', 'Provider', 'Status', 'Revenue INR', 'Currency', 'Converted At'],
          rows: convStamp.rows.map((r) => [
            r.id, r.conversion_type, r.order_id || '', r.customer_id || '', r.payment_provider || '', r.conversion_status, Number(r.revenue_inr || 0), r.currency, new Date(r.converted_at).toISOString(),
          ]),
        },
        {
          name: 'Leads',
          headers: ['Lead ID', 'Type', 'Status', 'Marketing Opt-In', 'Visitor ID', 'Landing Path', 'Created At'],
          rows: leadsStamp.rows.map((r) => [
            r.id, r.lead_type, r.status, Boolean(r.marketing_opt_in), r.visitor_id || '', r.landing_path || '', new Date(r.created_at).toISOString(),
          ]),
        },
      ]);

      const tmpPath = `${filePath}.tmp`;
      fs.writeFileSync(tmpPath, workbookBuf);
      fs.renameSync(tmpPath, filePath);

      const sha256 = crypto.createHash('sha256').update(workbookBuf).digest('hex');

      const insertBatch = await client.query(
        `INSERT INTO "analytics_archive_batches" (
          "id", "batch_label", "cutoff_before_date", "file_name", "file_path",
          "file_sha256", "file_size_bytes", "row_counts", "status"
        ) VALUES ($1, $2, $3::date, $4, $5, $6, $7, $8::jsonb, 'READY_FOR_DOWNLOAD')
        RETURNING "created_at";`,
        [batchId, batchLabel, cutoffIso, fileName, filePath, sha256, workbookBuf.length, JSON.stringify(rowCounts)]
      );

      await client.query('COMMIT');

      return {
        id: batchId,
        batchLabel,
        cutoffBeforeDate: cutoffIso,
        fileName,
        fileSha256: sha256,
        fileSizeBytes: workbookBuf.length,
        rowCounts,
        status: 'READY_FOR_DOWNLOAD',
        downloadCount: 0,
        lastDownloadedAt: null,
        purgedAt: null,
        createdAt: new Date(insertBatch.rows[0].created_at).toISOString(),
      };
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      try {
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        if (fs.existsSync(`${filePath}.tmp`)) fs.unlinkSync(`${filePath}.tmp`);
      } catch {}
      throw err;
    } finally {
      client.release();
    }
  }

  static async listArchiveBatches(pool: Pool = getAnalyticsPool()): Promise<ArchiveBatchDto[]> {
    await ensureAnalyticsSchema(pool);
    const res = await pool.query(
      `SELECT * FROM "analytics_archive_batches" ORDER BY "created_at" DESC LIMIT 50;`
    );
    return res.rows.map((r) => ({
      id: r.id,
      batchLabel: r.batch_label,
      cutoffBeforeDate: new Date(r.cutoff_before_date).toISOString().slice(0, 10),
      fileName: r.file_name,
      fileSha256: r.file_sha256,
      fileSizeBytes: Number(r.file_size_bytes),
      rowCounts: r.row_counts,
      status: r.status,
      downloadCount: r.download_count,
      lastDownloadedAt: r.last_downloaded_at ? new Date(r.last_downloaded_at).toISOString() : null,
      purgedAt: r.purged_at ? new Date(r.purged_at).toISOString() : null,
      createdAt: new Date(r.created_at).toISOString(),
    }));
  }

  /**
   * Stage 2: Verifies file SHA-256 on disk, returns Buffer for download, and marks batch DOWNLOADED_PENDING_CONFIRM.
   * NEVER deletes DB rows during HTTP streaming so incomplete transfers cannot cause data loss.
   */
  static async getVerifiedArchiveDownload(
    batchId: string,
    pool: Pool = getAnalyticsPool()
  ): Promise<{ fileName: string; fileSha256: string; buffer: Buffer } | null> {
    await ensureAnalyticsSchema(pool);
    const res = await pool.query(
      `SELECT "file_name", "file_path", "file_sha256", "status"
       FROM "analytics_archive_batches" WHERE "id" = $1 LIMIT 1;`,
      [batchId]
    );
    const row = res.rows[0];
    if (!row || !row.file_path || !fs.existsSync(row.file_path)) {
      return null;
    }

    const buffer = fs.readFileSync(row.file_path);
    const actualHash = crypto.createHash('sha256').update(buffer).digest('hex');
    if (actualHash !== row.file_sha256) {
      throw new Error('ARCHIVE_CHECKSUM_MISMATCH: Refusing to serve corrupted archive workbook.');
    }

    await pool.query(
      `UPDATE "analytics_archive_batches"
       SET "download_count" = "download_count" + 1,
           "last_downloaded_at" = now(),
           "status" = CASE WHEN "status" = 'READY_FOR_DOWNLOAD' THEN 'DOWNLOADED_PENDING_CONFIRM' ELSE "status" END
       WHERE "id" = $1;`,
      [batchId]
    );

    return {
      fileName: row.file_name,
      fileSha256: actualHash,
      buffer,
    };
  }

  /**
   * Stage 3: Permanently purges stamped rows > 30 days ONLY after confirmed download receipt (downloadCount >= 1).
   */
  static async confirmPurgeArchiveBatch(
    batchId: string,
    adminId: string,
    pool: Pool = getAnalyticsPool()
  ): Promise<{ purged: boolean; deletedRows: number }> {
    await ensureAnalyticsSchema(pool);
    const client = await pool.connect();
    let filePathToDelete: string | null = null;

    try {
      await client.query('BEGIN');
      const batchRes = await client.query<{
        id: string;
        status: string;
        download_count: number;
        file_path: string;
      }>(
        `SELECT "id", "status", "download_count", "file_path"
         FROM "analytics_archive_batches"
         WHERE "id" = $1
         FOR UPDATE;`,
        [batchId]
      );
      const batch = batchRes.rows[0];
      if (!batch) {
        await client.query('ROLLBACK');
        return { purged: false, deletedRows: 0 };
      }
      if (batch.status === 'PURGED_AFTER_DOWNLOAD') {
        await client.query('COMMIT');
        return { purged: true, deletedRows: 0 };
      }
      if (batch.download_count < 1) {
        throw new Error('DOWNLOAD_REQUIRED_BEFORE_PURGE: Archive workbook must be downloaded at least once before DB purge.');
      }

      const d1 = await client.query(`DELETE FROM "analytics_events" WHERE "archive_batch_id" = $1;`, [batchId]);
      const d2 = await client.query(`DELETE FROM "analytics_conversion_attributions" WHERE "archive_batch_id" = $1;`, [batchId]);
      const d3 = await client.query(`DELETE FROM "analytics_leads" WHERE "archive_batch_id" = $1;`, [batchId]);
      const d4 = await client.query(`DELETE FROM "marketing_attributions" WHERE "archive_batch_id" = $1;`, [batchId]);
      const d5 = await client.query(`DELETE FROM "analytics_sessions" WHERE "archive_batch_id" = $1;`, [batchId]);

      const deletedRows =
        (d1.rowCount || 0) + (d2.rowCount || 0) + (d3.rowCount || 0) + (d4.rowCount || 0) + (d5.rowCount || 0);

      await client.query(
        `UPDATE "analytics_archive_batches"
         SET "status" = 'PURGED_AFTER_DOWNLOAD',
             "purged_by_admin_id" = $2,
             "purged_at" = now()
         WHERE "id" = $1;`,
        [batchId, adminId]
      );

      filePathToDelete = batch.file_path;
      await client.query('COMMIT');

      // Delete temporary server copy strictly AFTER Postgres COMMIT succeeds
      if (filePathToDelete && fs.existsSync(filePathToDelete)) {
        try {
          fs.unlinkSync(filePathToDelete);
        } catch {}
      }

      return { purged: true, deletedRows };
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      throw err;
    } finally {
      client.release();
    }
  }
}

export class AnalyticsModuleService {
  get engine() {
    return AnalyticsEngine;
  }

  async flushGa4Outbox(limit = 20, fetchFn?: FetchImpl) {
    return processGa4OutboxBatch(getAnalyticsPool(), { limit, fetchFn });
  }
}
