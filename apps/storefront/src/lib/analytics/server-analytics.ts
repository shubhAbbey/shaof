import type { NextRequest } from 'next/server';
import {
  ATEEVRA_CONSENT_COOKIE,
  ATEEVRA_SESSION_COOKIE,
  ATEEVRA_VISITOR_COOKIE,
  DEFAULT_CONSENT_PREFERENCES,
  type ConsentPreferencesDto,
} from '@ecom/types';
import { env } from '../../config/env';

const S2S_TIMEOUT_MS = 3500;

export function parseConsentCookieValue(rawValue?: string | null): ConsentPreferencesDto {
  if (!rawValue) return { ...DEFAULT_CONSENT_PREFERENCES };
  try {
    const parsed = JSON.parse(decodeURIComponent(rawValue));
    return {
      analytics: Boolean(parsed.analytics),
      marketing: Boolean(parsed.marketing),
      decisionMade: Boolean(parsed.decisionMade),
      decisionTimestamp: typeof parsed.decisionTimestamp === 'string' ? parsed.decisionTimestamp : null,
      version: typeof parsed.version === 'string' ? parsed.version : DEFAULT_CONSENT_PREFERENCES.version,
    };
  } catch {
    return { ...DEFAULT_CONSENT_PREFERENCES };
  }
}

export function extractGaClientAndSessionIds(req: NextRequest): {
  gaClientId: string | null;
  gaSessionId: string | null;
} {
  const gaCookie = req.cookies.get('_ga')?.value || '';
  let gaClientId: string | null = null;
  if (gaCookie) {
    // Format: GA1.1.1234567890.1712345678 -> last two dot segments form client_id
    const parts = gaCookie.split('.');
    if (parts.length >= 4) {
      gaClientId = `${parts[2]}.${parts[3]}`;
    } else if (/^\d+\.\d+$/.test(gaCookie)) {
      gaClientId = gaCookie;
    }
  }

  let gaSessionId: string | null = null;
  const allCookies = req.cookies.getAll();
  for (const c of allCookies) {
    if (c.name.startsWith('_ga_') && c.value) {
      // GA4 cookie formats: GS1.1.<sessionId>.<count>... OR GS2.1.s<sessionId>$o1...
      const sMatch = c.value.match(/(?:^|\.)s?(\d{8,12})(?:\$|\.)/) || c.value.match(/^GS1\.\d+\.(\d+)\./);
      if (sMatch?.[1]) {
        gaSessionId = sMatch[1];
        break;
      }
    }
  }

  return { gaClientId, gaSessionId };
}

export function extractAnalyticsContextFromRequest(req: NextRequest): {
  visitorId: string | null;
  sessionId: string | null;
  consent: ConsentPreferencesDto;
  gaClientId: string | null;
  gaSessionId: string | null;
} {
  const consent = parseConsentCookieValue(req.cookies.get(ATEEVRA_CONSENT_COOKIE)?.value);
  const visitorId = consent.analytics ? req.cookies.get(ATEEVRA_VISITOR_COOKIE)?.value || null : null;
  const sessionId = consent.analytics ? req.cookies.get(ATEEVRA_SESSION_COOKIE)?.value || null : null;
  const { gaClientId, gaSessionId } = consent.analytics
    ? extractGaClientAndSessionIds(req)
    : { gaClientId: null, gaSessionId: null };

  return { visitorId, sessionId, consent, gaClientId, gaSessionId };
}

async function postBackendAnalyticsS2S(path: string, payload: unknown): Promise<{ ok: boolean; data?: any }> {
  if (!env.analyticsEnabled) return { ok: false };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), S2S_TIMEOUT_MS);

  try {
    const publishableKey = env.medusaServerPublishableKey || env.medusaPublishableKey || '';
    const res = await fetch(`${env.medusaInternalUrl}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-s2s-auth-token': env.s2sAuthToken || '',
        ...(publishableKey ? { 'x-publishable-api-key': publishableKey } : {}),
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
      cache: 'no-store',
    });
    if (!res.ok) return { ok: false };
    const data = await res.json().catch(() => ({}));
    return { ok: true, data };
  } catch {
    return { ok: false };
  } finally {
    clearTimeout(timer);
  }
}

export async function forwardAnalyticsCollect(payload: unknown): Promise<{ ok: boolean; data?: any }> {
  return postBackendAnalyticsS2S('/store/analytics/collect', payload);
}

export async function forwardConsentUpdate(payload: {
  visitorId: string;
  analytics: boolean;
  marketing: boolean;
  version?: string;
}): Promise<void> {
  await postBackendAnalyticsS2S('/store/analytics/consent', payload);
}

export function forwardCustomerAttributionNonBlocking(payload: {
  customerId: string;
  visitorId?: string | null;
  sessionId?: string | null;
  isNewRegistration?: boolean;
}): void {
  if (!payload.customerId) return;
  void postBackendAnalyticsS2S('/store/analytics/customer', payload);
}

export function forwardCartAttributionNonBlocking(payload: {
  cartId: string;
  visitorId?: string | null;
  sessionId?: string | null;
  customerId?: string | null;
  sourceCartId?: string | null;
}): void {
  if (!payload.cartId) return;
  void postBackendAnalyticsS2S('/store/analytics/cart', payload);
}

export async function forwardLeadSubmission(payload: unknown): Promise<{ ok: boolean; data?: any }> {
  return postBackendAnalyticsS2S('/store/analytics/lead', payload);
}

export function forwardOrderConversionNonBlocking(payload: unknown): void {
  void postBackendAnalyticsS2S('/store/analytics/conversion', payload);
}

export function forwardOrderConversionStatusNonBlocking(payload: {
  orderId: string;
  conversionStatus: 'canceled' | 'refunded' | 'paid' | 'cod_confirmed';
  paymentStatus?: string;
}): void {
  if (!payload.orderId) return;
  void postBackendAnalyticsS2S('/store/analytics/conversion-status', payload);
}
