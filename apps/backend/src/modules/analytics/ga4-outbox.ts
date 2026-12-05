import crypto from 'crypto';
import type { Pool, PoolClient } from 'pg';

export interface Ga4OutboxConfig {
  measurementId: string;
  apiSecret: string;
  mpEnabled: boolean;
  propertyId: string;
  serviceAccountEmail: string;
  serviceAccountPrivateKey: string;
}

export function getGa4ServerConfig(): Ga4OutboxConfig {
  return {
    measurementId: (process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID || '').trim(),
    apiSecret: (process.env.GA4_API_SECRET || '').trim(),
    mpEnabled: process.env.ANALYTICS_MP_ENABLED === 'true',
    propertyId: (process.env.GA4_PROPERTY_ID || '').trim(),
    serviceAccountEmail: (process.env.GA4_SERVICE_ACCOUNT_EMAIL || '').trim(),
    serviceAccountPrivateKey: (process.env.GA4_SERVICE_ACCOUNT_PRIVATE_KEY || '').replace(/\\n/g, '\n').trim(),
  };
}

export function isGa4MeasurementProtocolConfigured(cfg = getGa4ServerConfig()): boolean {
  return Boolean(cfg.mpEnabled && cfg.measurementId && cfg.apiSecret);
}

export function isGa4DataApiConfigured(cfg = getGa4ServerConfig()): boolean {
  return Boolean(cfg.propertyId && cfg.serviceAccountEmail && cfg.serviceAccountPrivateKey);
}

export interface PurchaseOutboxInput {
  orderId: string;
  visitorId: string | null;
  customerId: string | null;
  gaClientId: string | null;
  gaSessionId: string | null;
  currency: 'INR';
  revenueInr: number;
  shippingInr?: number;
  taxInr?: number;
  paymentType: string;
  items: Array<{
    item_id: string;
    item_name: string;
    price: number;
    quantity: number;
    item_brand?: string;
    item_category?: string;
  }>;
}

/**
 * Enqueues a durable GA4 Measurement Protocol `purchase` event inside the Postgres transaction.
 * Guarantees exactly-once creation per orderId via `idempotency_key`.
 */
export async function enqueueGa4PurchaseOutbox(
  client: PoolClient,
  input: PurchaseOutboxInput
): Promise<string | null> {
  const clientId = (input.gaClientId || input.visitorId || `srv_${input.orderId}`).slice(0, 128);
  const cleanSessionId =
    input.gaSessionId && /^\d+$/.test(input.gaSessionId.trim()) ? input.gaSessionId.trim() : undefined;

  const params: Record<string, unknown> = {
    transaction_id: input.orderId,
    currency: 'INR',
    value: Number(input.revenueInr.toFixed(2)),
    payment_type: input.paymentType,
    engagement_time_msec: 100,
    items: input.items.slice(0, 50),
  };

  if (typeof input.shippingInr === 'number' && Number.isFinite(input.shippingInr)) {
    params.shipping = Number(input.shippingInr.toFixed(2));
  }
  if (typeof input.taxInr === 'number' && Number.isFinite(input.taxInr)) {
    params.tax = Number(input.taxInr.toFixed(2));
  }
  if (cleanSessionId) {
    params.session_id = cleanSessionId;
  }

  const payload: Record<string, unknown> = {
    client_id: clientId,
    events: [
      {
        name: 'purchase',
        params,
      },
    ],
  };

  if (input.customerId) {
    payload.user_id = input.customerId;
  }

  const res = await client.query<{ id: string }>(
    `INSERT INTO "analytics_ga4_outbox" (
      "idempotency_key", "event_name", "order_id", "visitor_id", "ga_client_id", "ga_session_id", "payload", "status"
    ) VALUES ($1, 'purchase', $2, $3, $4, $5, $6::jsonb, 'PENDING')
    ON CONFLICT ("idempotency_key") DO NOTHING
    RETURNING "id";`,
    [
      `purchase:${input.orderId}`,
      input.orderId,
      input.visitorId,
      clientId,
      cleanSessionId || null,
      JSON.stringify(payload),
    ]
  );

  return res.rows[0]?.id || null;
}

export type FetchImpl = typeof fetch;

/**
 * Safely dispatches queued GA4 Measurement Protocol events with retry/backoff states.
 * Never throws or disrupts order flows; remains a clean no-op until credentials are set.
 */
export async function processGa4OutboxBatch(
  pool: Pool,
  options?: { limit?: number; fetchFn?: FetchImpl; configOverride?: Partial<Ga4OutboxConfig> }
): Promise<{
  configured: boolean;
  processed: number;
  sent: number;
  retried: number;
  deadLettered: number;
}> {
  const baseCfg = getGa4ServerConfig();
  const cfg: Ga4OutboxConfig = { ...baseCfg, ...options?.configOverride };

  if (!isGa4MeasurementProtocolConfigured(cfg)) {
    return { configured: false, processed: 0, sent: 0, retried: 0, deadLettered: 0 };
  }

  const limit = Math.min(Math.max(options?.limit ?? 20, 1), 100);
  const fetchFn = options?.fetchFn ?? fetch;

  const pickedClient = await pool.connect();
  let rows: Array<{ id: string; payload: Record<string, unknown>; attempt_count: number; max_attempts: number }> = [];
  try {
    await pickedClient.query('BEGIN');
    const selected = await pickedClient.query<{
      id: string;
      payload: Record<string, unknown>;
      attempt_count: number;
      max_attempts: number;
    }>(
      `SELECT "id", "payload", "attempt_count", "max_attempts"
       FROM "analytics_ga4_outbox"
       WHERE "status" IN ('PENDING', 'FAILED_RETRY')
         AND "next_retry_at" <= now()
       ORDER BY "created_at" ASC
       LIMIT $1
       FOR UPDATE SKIP LOCKED;`,
      [limit]
    );
    rows = selected.rows;

    if (rows.length > 0) {
      await pickedClient.query(
        `UPDATE "analytics_ga4_outbox"
         SET "status" = 'PROCESSING', "updated_at" = now()
         WHERE "id" = ANY($1::uuid[]);`,
        [rows.map((r) => r.id)]
      );
    }
    await pickedClient.query('COMMIT');
  } catch (err) {
    await pickedClient.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    pickedClient.release();
  }

  let sent = 0;
  let retried = 0;
  let deadLettered = 0;

  const collectUrl = `https://www.google-analytics.com/mp/collect?measurement_id=${encodeURIComponent(
    cfg.measurementId
  )}&api_secret=${encodeURIComponent(cfg.apiSecret)}`;

  for (const row of rows) {
    const nextAttempt = row.attempt_count + 1;
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 1500);
      const res = await fetchFn(collectUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(row.payload),
        signal: controller.signal,
      }).finally(() => clearTimeout(timer));

      if (res.ok) {
        await pool.query(
          `UPDATE "analytics_ga4_outbox"
           SET "status" = 'SENT', "attempt_count" = $2, "sent_at" = now(), "last_error" = NULL, "updated_at" = now()
           WHERE "id" = $1;`,
          [row.id, nextAttempt]
        );
        sent++;
      } else {
        throw new Error(`GA4 MP HTTP ${res.status}`);
      }
    } catch (err: any) {
      const errMsg = String(err?.message || err || 'Unknown GA4 MP failure').slice(0, 500);
      const exhausted = nextAttempt >= row.max_attempts;
      const delaySec = Math.min(3600, Math.pow(2, nextAttempt) * 15);
      await pool.query(
        `UPDATE "analytics_ga4_outbox"
         SET "status" = $2,
             "attempt_count" = $3,
             "last_error" = $4,
             "next_retry_at" = now() + ($5 || ' seconds')::interval,
             "updated_at" = now()
         WHERE "id" = $1;`,
        [row.id, exhausted ? 'DEAD_LETTER' : 'FAILED_RETRY', nextAttempt, errMsg, String(delaySec)]
      );
      if (exhausted) deadLettered++;
      else retried++;
    }
  }

  return {
    configured: true,
    processed: rows.length,
    sent,
    retried,
    deadLettered,
  };
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

/**
 * Optional read-only GA4 Data API v1 reporter using Node native RSA-SHA256 JWT assertion.
 * Safely disabled unless GA4_PROPERTY_ID, GA4_SERVICE_ACCOUNT_EMAIL, and GA4_SERVICE_ACCOUNT_PRIVATE_KEY are set.
 */
export async function fetchGa4DataApiSummary(options?: {
  days?: number;
  fetchFn?: FetchImpl;
  configOverride?: Partial<Ga4OutboxConfig>;
}): Promise<{
  configured: boolean;
  source: 'ga4_data_api' | 'disabled';
  rows: Array<{
    source: string;
    medium: string;
    campaign: string;
    activeUsers: number;
    sessions: number;
    purchases: number;
    purchaseRevenue: number;
  }>;
  error?: string;
}> {
  const cfg: Ga4OutboxConfig = { ...getGa4ServerConfig(), ...options?.configOverride };
  if (!isGa4DataApiConfigured(cfg)) {
    return { configured: false, source: 'disabled', rows: [] };
  }

  const fetchFn = options?.fetchFn ?? fetch;
  const days = Math.min(Math.max(options?.days ?? 30, 1), 365);

  try {
    const now = Math.floor(Date.now() / 1000);
    const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
    const claim = base64UrlEncode(
      JSON.stringify({
        iss: cfg.serviceAccountEmail,
        scope: 'https://www.googleapis.com/auth/analytics.readonly',
        aud: 'https://oauth2.googleapis.com/token',
        exp: now + 3600,
        iat: now,
      })
    );
    const signer = crypto.createSign('RSA-SHA256');
    signer.update(`${header}.${claim}`);
    const signature = base64UrlEncode(signer.sign(cfg.serviceAccountPrivateKey));
    const assertion = `${header}.${claim}.${signature}`;

    const tokenRes = await fetchFn('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${encodeURIComponent(assertion)}`,
    });
    if (!tokenRes.ok) {
      return { configured: true, source: 'ga4_data_api', rows: [], error: `OAuth HTTP ${tokenRes.status}` };
    }
    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      return { configured: true, source: 'ga4_data_api', rows: [], error: 'Missing OAuth access token' };
    }

    const prop = cfg.propertyId.startsWith('properties/') ? cfg.propertyId : `properties/${cfg.propertyId}`;
    const reportRes = await fetchFn(`https://analyticsdata.googleapis.com/v1beta/${prop}:runReport`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenJson.access_token}`,
      },
      body: JSON.stringify({
        dateRanges: [{ startDate: `${days}daysAgo`, endDate: 'today' }],
        dimensions: [
          { name: 'sessionSource' },
          { name: 'sessionMedium' },
          { name: 'sessionCampaignName' },
        ],
        metrics: [
          { name: 'activeUsers' },
          { name: 'sessions' },
          { name: 'ecommercePurchases' },
          { name: 'purchaseRevenue' },
        ],
        limit: 50,
      }),
    });

    if (!reportRes.ok) {
      return { configured: true, source: 'ga4_data_api', rows: [], error: `Data API HTTP ${reportRes.status}` };
    }

    const reportJson = (await reportRes.json()) as { rows?: Array<any> };
    const mapped = (reportJson.rows || []).map((r) => ({
      source: r.dimensionValues?.[0]?.value || '(not set)',
      medium: r.dimensionValues?.[1]?.value || '(not set)',
      campaign: r.dimensionValues?.[2]?.value || '(not set)',
      activeUsers: Number(r.metricValues?.[0]?.value || 0),
      sessions: Number(r.metricValues?.[1]?.value || 0),
      purchases: Number(r.metricValues?.[2]?.value || 0),
      purchaseRevenue: Number(r.metricValues?.[3]?.value || 0),
    }));

    return { configured: true, source: 'ga4_data_api', rows: mapped };
  } catch (err: any) {
    return { configured: true, source: 'ga4_data_api', rows: [], error: err?.message || 'GA4 Data API failed' };
  }
}
