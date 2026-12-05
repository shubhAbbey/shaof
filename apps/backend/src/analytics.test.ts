import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { Pool } from 'pg';
import {
  AnalyticsEngine,
  ensureAnalyticsSchema,
  processGa4OutboxBatch,
  buildXlsxWorkbookBuffer,
} from './modules/analytics/index';
import { GET as adminOverviewGet } from './api/admin/marketplace/analytics/overview/route';
import { POST as adminPurgePost } from './api/admin/marketplace/analytics/archives/[batchId]/confirm-purge/route';

const DB_URL =
  process.env.DATABASE_URL ||
  'postgres://postgres:postgres_secure_password@localhost:5432/medusa_db';

describe('Phase E/G: First-Party Attribution, GA4 Outbox, Security & 1-Month Excel Archive', () => {
  let pool: Pool;
  const testPrefix = `test_p17_${Date.now()}`;
  const tmpArchiveDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ateevra_arch_'));

  before(async () => {
    pool = new Pool({ connectionString: DB_URL, idleTimeoutMillis: 100 });
    await ensureAnalyticsSchema(pool, true);
  });

  after(async () => {
    await pool.query(`DELETE FROM "analytics_ga4_outbox" WHERE "order_id" LIKE $1`, [`${testPrefix}%`]);
    await pool.query(`DELETE FROM "analytics_conversion_attributions" WHERE "visitor_id" LIKE $1 OR "order_id" LIKE $1`, [`${testPrefix}%`]);
    await pool.query(`DELETE FROM "analytics_leads" WHERE "visitor_id" LIKE $1`, [`${testPrefix}%`]);
    await pool.query(`DELETE FROM "analytics_cart_attributions" WHERE "cart_id" LIKE $1`, [`${testPrefix}%`]);
    await pool.query(`DELETE FROM "analytics_customer_attributions" WHERE "customer_id" LIKE $1`, [`${testPrefix}%`]);
    await pool.query(`DELETE FROM "analytics_events" WHERE "visitor_id" LIKE $1`, [`${testPrefix}%`]);
    await pool.query(`DELETE FROM "marketing_attributions" WHERE "visitor_id" LIKE $1`, [`${testPrefix}%`]);
    await pool.query(`DELETE FROM "analytics_sessions" WHERE "visitor_id" LIKE $1`, [`${testPrefix}%`]);
    await pool.query(`DELETE FROM "analytics_visitors" WHERE "id" LIKE $1`, [`${testPrefix}%`]);
    await pool.query(`DELETE FROM "analytics_daily_rollups" WHERE "campaign" LIKE $1`, [`${testPrefix}%`]);
    await pool.query(`DELETE FROM "analytics_archive_batches" WHERE "batch_label" LIKE 'ateevra_analytics_before_%'`);
    await pool.end();
    try {
      fs.rmSync(tmpArchiveDir, { recursive: true, force: true });
    } catch {}
  });

  it('preserves first-touch vs last non-direct-touch across Instagram -> Google Ads -> Direct visits', async () => {
    const visitorId = `${testPrefix}_vis_1`;
    const sess1 = `${testPrefix}_ses_1`;
    const sess2 = `${testPrefix}_ses_2`;
    const sess3 = `${testPrefix}_ses_3`;

    // 1. Day 1: Instagram campaign
    const r1 = await AnalyticsEngine.recordVisitAndAttribution(
      {
        visitorId,
        sessionId: sess1,
        landingUrl: `https://ateevra.com/product/silk-saree?utm_source=instagram&utm_medium=paid_social&utm_campaign=${testPrefix}_winter`,
        referrerUrl: 'https://l.instagram.com/',
        gaClientId: '111.222',
        gaSessionId: '1700000100',
        consentAnalytics: true,
        consentMarketing: true,
      },
      pool
    );
    assert.ok(r1.firstTouchAttributionId);
    assert.equal(r1.firstTouchAttributionId, r1.lastNonDirectAttributionId);

    // 2. Later: Google Ads click
    const r2 = await AnalyticsEngine.recordVisitAndAttribution(
      {
        visitorId,
        sessionId: sess2,
        landingUrl: `https://ateevra.com/category/women?utm_source=google&utm_medium=cpc&utm_campaign=${testPrefix}_search&gclid=CjwK123`,
        consentAnalytics: true,
        consentMarketing: true,
      },
      pool
    );
    assert.equal(r2.firstTouchAttributionId, r1.firstTouchAttributionId, 'First touch must remain Instagram');
    assert.notEqual(r2.lastNonDirectAttributionId, r1.firstTouchAttributionId, 'Last non-direct must update to Google');

    // 3. Direct return must NOT overwrite last non-direct attribution
    const r3 = await AnalyticsEngine.recordVisitAndAttribution(
      {
        visitorId,
        sessionId: sess3,
        landingUrl: 'https://ateevra.com/cart',
        consentAnalytics: true,
        consentMarketing: false,
      },
      pool
    );
    assert.equal(r3.parsedTouch.isDirect, true);
    assert.equal(r3.firstTouchAttributionId, r1.firstTouchAttributionId);
    assert.equal(r3.lastNonDirectAttributionId, r2.lastNonDirectAttributionId);
  });

  it('links customer registration, guest-to-customer cart merge, leads, and idempotent conversion + GA4 outbox', async () => {
    const visitorId = `${testPrefix}_vis_1`;
    const sess2 = `${testPrefix}_ses_2`;
    const customerId = `${testPrefix}_cust_1`;
    const guestCartId = `${testPrefix}_cart_guest`;
    const mergedCartId = `${testPrefix}_cart_user`;
    const orderId = `${testPrefix}_ord_1`;

    // Registration preserves initial first touch even if registered on later session
    await AnalyticsEngine.linkCustomerRegistration(
      { customerId, visitorId, sessionId: sess2, isNewRegistration: true },
      pool
    );

    // Guest cart created, then merged into customer cart
    await AnalyticsEngine.linkCartAttribution({ cartId: guestCartId, visitorId, sessionId: sess2 }, pool);
    await AnalyticsEngine.linkCartAttribution(
      { cartId: mergedCartId, sourceCartId: guestCartId, customerId },
      pool
    );

    const cartCheck = await pool.query(
      `SELECT "first_touch_attribution_id", "last_non_direct_attribution_id" FROM "analytics_cart_attributions" WHERE "cart_id" = $1;`,
      [mergedCartId]
    );
    assert.ok(cartCheck.rows[0]?.first_touch_attribution_id);
    assert.ok(cartCheck.rows[0]?.last_non_direct_attribution_id);

    // Newsletter subscription kept distinct from sales enquiry, email hashed
    const nl = await AnalyticsEngine.recordLead(
      {
        leadType: 'newsletter_subscription',
        email: 'shopper@example.com',
        marketingOptIn: true,
        visitorId,
        sessionId: sess2,
      },
      pool
    );
    assert.ok(nl.leadId);
    const leadRow = await pool.query(`SELECT "contact_hash", "contact_domain" FROM "analytics_leads" WHERE "id" = $1;`, [
      nl.leadId,
    ]);
    assert.notEqual(leadRow.rows[0].contact_hash, 'shopper@example.com');
    assert.equal(leadRow.rows[0].contact_domain, 'example.com');

    // Duplicate order conversion attempts (verify + webhook replay)
    const firstConv = await AnalyticsEngine.recordOrderConversion(
      {
        orderId,
        orderSource: 'bff_redis',
        cartId: mergedCartId,
        customerId,
        visitorId,
        sessionId: sess2,
        paymentProvider: 'razorpay',
        paymentStatus: 'captured',
        conversionStatus: 'paid',
        revenueInr: 2499,
        items: [{ productId: 'prod_1', title: 'Banarasi Saree', priceInr: 2499, quantity: 1 }],
      },
      pool
    );
    assert.equal(firstConv.recorded, true);
    assert.equal(firstConv.outboxQueued, true);

    const duplicateWebhook = await AnalyticsEngine.recordOrderConversion(
      {
        orderId,
        orderSource: 'bff_redis',
        cartId: mergedCartId,
        customerId,
        visitorId,
        sessionId: sess2,
        paymentProvider: 'razorpay',
        paymentStatus: 'captured',
        conversionStatus: 'paid',
        revenueInr: 2499,
      },
      pool
    );
    assert.equal(duplicateWebhook.recorded, false);
    assert.equal(duplicateWebhook.outboxQueued, false);

    // Durable outbox retry on transient failure -> SENT on recovery
    const failFlush = await processGa4OutboxBatch(pool, {
      configOverride: { measurementId: 'G-TEST1234', apiSecret: 'sec_test', mpEnabled: true },
      fetchFn: async () => new Response('upstream err', { status: 503 }),
    });
    assert.equal(failFlush.retried, 1);

    await pool.query(`UPDATE "analytics_ga4_outbox" SET "next_retry_at" = now() - interval '1 second' WHERE "order_id" = $1;`, [
      orderId,
    ]);
    const okFlush = await processGa4OutboxBatch(pool, {
      configOverride: { measurementId: 'G-TEST1234', apiSecret: 'sec_test', mpEnabled: true },
      fetchFn: async () => new Response(null, { status: 204 }),
    });
    assert.equal(okFlush.sent, 1);
  });

  it('tracks COD order confirmation and cancellation transitions accurately', async () => {
    const codOrderId = `${testPrefix}_ord_cod`;
    const res = await AnalyticsEngine.recordOrderConversion(
      {
        orderId: codOrderId,
        orderSource: 'bff_redis',
        customerId: `${testPrefix}_cust_1`,
        paymentProvider: 'system_manual',
        paymentStatus: 'awaiting',
        conversionStatus: 'cod_confirmed',
        revenueInr: 1299,
        enforceConsentForGa4: false,
      },
      pool
    );
    assert.equal(res.recorded, true);

    const canceled = await AnalyticsEngine.updateOrderConversionStatus(codOrderId, 'canceled', 'canceled', pool);
    assert.equal(canceled, 1);

    const row = await pool.query(`SELECT "conversion_status" FROM "analytics_conversion_attributions" WHERE "order_id" = $1;`, [
      codOrderId,
    ]);
    assert.equal(row.rows[0].conversion_status, 'canceled');
  });

  it('generates multi-sheet .xlsx, preserves daily rollups, and blocks DB purge until verified download', async () => {
    const buf = buildXlsxWorkbookBuffer([{ name: 'TestSheet', headers: ['ColA', 'ColB'], rows: [['Hello', 42]] }]);
    assert.equal(buf.slice(0, 2).toString('utf8'), 'PK', 'Valid OOXML ZIP signature');

    const visitorId = `${testPrefix}_vis_old`;
    const sessOld = `${testPrefix}_ses_old`;
    const attrId = '00000000-0000-4000-8000-000000000001';

    await pool.query(
      `INSERT INTO "analytics_visitors" ("id", "consent_analytics") VALUES ($1, true) ON CONFLICT DO NOTHING;`,
      [visitorId]
    );
    await pool.query(
      `INSERT INTO "analytics_sessions" ("id", "visitor_id", "source", "medium", "campaign", "started_at")
       VALUES ($1, $2, 'instagram', 'paid_social', $3, now() - interval '45 days');`,
      [sessOld, visitorId, `${testPrefix}_old_camp`]
    );
    await pool.query(
      `INSERT INTO "analytics_events" ("event_name", "visitor_id", "session_id", "page_path", "occurred_at")
       VALUES ('page_view', $1, $2, '/old-landing', now() - interval '45 days');`,
      [visitorId, sessOld]
    );
    await pool.query(
      `INSERT INTO "marketing_attributions" ("id", "visitor_id", "session_id", "touch_classification", "captured_at")
       VALUES ($1::uuid, $2, $3, 'explicit_utm', now() - interval '45 days')
       ON CONFLICT DO NOTHING;`,
      [attrId, visitorId, sessOld]
    ).catch(() => {});

    const batch = await AnalyticsEngine.createRetentionArchiveBatch(
      { retentionDays: 30, archiveDir: tmpArchiveDir },
      pool
    );
    assert.ok(batch);
    assert.equal(batch.status, 'READY_FOR_DOWNLOAD');
    assert.ok(batch.rowCounts.sessions >= 1);

    // Must block purge before download
    await assert.rejects(
      () => AnalyticsEngine.confirmPurgeArchiveBatch(batch.id, 'admin_test', pool),
      /DOWNLOAD_REQUIRED_BEFORE_PURGE/
    );

    // Verify SHA-256 download
    const downloaded = await AnalyticsEngine.getVerifiedArchiveDownload(batch.id, pool);
    assert.ok(downloaded);
    assert.equal(downloaded.fileSha256, batch.fileSha256);
    assert.equal(downloaded.buffer.slice(0, 2).toString('utf8'), 'PK');

    // Confirm purge deletes stamped rows and cleans file, while daily rollup preserves campaign total
    const purgeResult = await AnalyticsEngine.confirmPurgeArchiveBatch(batch.id, 'admin_test', pool);
    assert.equal(purgeResult.purged, true);
    assert.ok(purgeResult.deletedRows >= 2);

    const remainingSess = await pool.query(`SELECT COUNT(*)::int AS c FROM "analytics_sessions" WHERE "id" = $1;`, [
      sessOld,
    ]);
    assert.equal(remainingSess.rows[0].c, 0);

    const rollupCheck = await pool.query(
      `SELECT "sessions_count" FROM "analytics_daily_rollups" WHERE "campaign" = $1;`,
      [`${testPrefix}_old_camp`]
    );
    assert.ok(rollupCheck.rows[0]?.sessions_count >= 1);
  });

  it('NEGATIVE SECURITY: blocks unauthenticated, customer, and merchant_user from Super Admin analytics APIs', async () => {
    const mkRes = () => {
      const state: { statusCode: number; body: any } = { statusCode: 200, body: null };
      const res: any = {
        status(code: number) {
          state.statusCode = code;
          return this;
        },
        json(payload: any) {
          state.body = payload;
          return this;
        },
        send(payload: any) {
          state.body = payload;
          return this;
        },
        setHeader() {},
      };
      return { res, state };
    };

    // Unauthenticated -> 401
    const rUnauth = mkRes();
    await adminOverviewGet({ headers: {}, url: '/admin/marketplace/analytics/overview' } as any, rUnauth.res);
    assert.equal(rUnauth.state.statusCode, 401);

    // Customer token -> 403
    const custToken = JSON.stringify({
      authenticated: true,
      authBoundary: 'store',
      actorType: 'customer',
      role: 'customer',
      userId: 'cust_1',
      isMfaVerified: false,
    });
    const rCust = mkRes();
    await adminOverviewGet(
      { headers: { authorization: `Bearer ${custToken}` }, url: '/admin/marketplace/analytics/overview' } as any,
      rCust.res
    );
    assert.equal(rCust.state.statusCode, 403);

    // Merchant token -> 403
    const merchToken = JSON.stringify({
      authenticated: true,
      authBoundary: 'merchant',
      actorType: 'merchant_user',
      role: 'owner',
      userId: 'usr_m1',
      merchantId: 'merch_1',
      isMfaVerified: true,
    });
    const rMerch = mkRes();
    await adminPurgePost(
      {
        headers: { authorization: `Bearer ${merchToken}` },
        params: { batchId: '00000000-0000-4000-8000-000000000099' },
        url: '/admin/marketplace/analytics/archives/1/confirm-purge',
      } as any,
      rMerch.res
    );
    assert.equal(rMerch.state.statusCode, 403);
  });
});
