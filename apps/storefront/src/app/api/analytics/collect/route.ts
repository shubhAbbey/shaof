import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import {
  ATEEVRA_CONSENT_COOKIE,
  ATEEVRA_SESSION_COOKIE,
  ATEEVRA_VISITOR_COOKIE,
  SESSION_COOKIE_MAX_AGE,
  VISITOR_COOKIE_MAX_AGE,
  sanitizeUrlForAnalytics,
} from '@ecom/types';
import {
  extractGaClientAndSessionIds,
  forwardAnalyticsCollect,
  parseConsentCookieValue,
} from '../../../../lib/analytics/server-analytics';
import { getRedisClient } from '../../../../lib/auth/redis-client';
import { SessionService, SESSION_COOKIE_NAME } from '../../../../lib/auth/session-service';

const COLLECT_LIMIT_PER_MIN = 120;

export async function POST(req: NextRequest) {
  try {
    // 1. Check explicit opt-in consent first (zero cookies/DB writes without consent)
    const consent = parseConsentCookieValue(req.cookies.get(ATEEVRA_CONSENT_COOKIE)?.value);
    if (!consent.analytics) {
      return NextResponse.json(
        { success: true, skipped: true, reason: 'ANALYTICS_CONSENT_NOT_GRANTED' },
        { status: 200 }
      );
    }

    // 2. Skip known Next.js prefetch probes cleanly
    if (
      req.headers.get('next-router-prefetch') === '1' ||
      req.headers.get('purpose') === 'prefetch'
    ) {
      return NextResponse.json({ success: true, skipped: true, reason: 'PREFETCH' });
    }

    // 3. Redis per-IP rate limiting to protect DB from abuse
    const ip =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      req.headers.get('x-real-ip') ||
      '127.0.0.1';
    try {
      const redis = getRedisClient();
      const key = `ratelimit:ip:${ip}:analytics_collect`;
      const current = await redis.incr(key);
      if (current === 1) await redis.expire(key, 60);
      if (current > COLLECT_LIMIT_PER_MIN) {
        return NextResponse.json({ success: false, error: 'RATE_LIMIT_EXCEEDED' }, { status: 429 });
      }
    } catch {
      // Fail open for telemetry rate limiter if Redis is degraded
    }

    const body = (await req.json().catch(() => ({}))) as {
      landingUrl?: string;
      referrerUrl?: string | null;
      forceNewSessionTouch?: boolean;
      events?: Array<{
        eventIdempotencyKey?: string;
        eventName?: string;
        cartId?: string | null;
        orderId?: string | null;
        productId?: string | null;
        categoryHandle?: string | null;
        pagePath?: string;
        metadata?: Record<string, unknown>;
      }>;
    };

    const existingVid = req.cookies.get(ATEEVRA_VISITOR_COOKIE)?.value;
    const existingSid = req.cookies.get(ATEEVRA_SESSION_COOKIE)?.value;
    const visitorId = existingVid || `vis_${crypto.randomUUID()}`;
    const sessionId = existingSid || `ses_${crypto.randomUUID()}`;

    // Resolve authenticated customerId strictly from server session (never trust client body)
    let customerId: string | null = null;
    try {
      const sessToken = req.cookies.get(SESSION_COOKIE_NAME)?.value;
      if (sessToken) {
        const custSess = await SessionService.getSession(sessToken);
        customerId = custSess?.id || null;
      }
    } catch {
      customerId = null;
    }

    const { gaClientId, gaSessionId } = extractGaClientAndSessionIds(req);
    const countryCode = (req.headers.get('cf-ipcountry') || req.headers.get('x-vercel-ip-country') || 'IN')
      .toUpperCase()
      .slice(0, 8);
    const userAgent = (req.headers.get('user-agent') || '').slice(0, 512);

    const safeEvents = Array.isArray(body.events)
      ? body.events
          .filter((e) => e && typeof e.eventName === 'string' && e.eventName.trim().length > 0)
          .slice(0, 25)
          .map((e) => ({
            eventIdempotencyKey: e.eventIdempotencyKey ? String(e.eventIdempotencyKey).slice(0, 160) : undefined,
            eventName: String(e.eventName).slice(0, 64),
            visitorId,
            sessionId,
            customerId,
            cartId: e.cartId ? String(e.cartId).slice(0, 128) : null,
            orderId: e.orderId ? String(e.orderId).slice(0, 128) : null,
            productId: e.productId ? String(e.productId).slice(0, 128) : null,
            categoryHandle: e.categoryHandle ? String(e.categoryHandle).slice(0, 128) : null,
            pagePath: sanitizeUrlForAnalytics(e.pagePath || '/').pathOnly,
            metadata: e.metadata && typeof e.metadata === 'object' ? e.metadata : {},
          }))
      : [];

    const visitPayload = body.landingUrl
      ? {
          visitorId,
          sessionId,
          landingUrl: body.landingUrl,
          referrerUrl: body.referrerUrl || null,
          gaClientId,
          gaSessionId,
          customerId,
          userAgent,
          countryCode,
          consentAnalytics: consent.analytics,
          consentMarketing: consent.marketing,
          consentVersion: consent.version,
          forceNewSessionTouch: Boolean(body.forceNewSessionTouch),
        }
      : undefined;

    const backendRes = await forwardAnalyticsCollect({
      visit: visitPayload,
      events: safeEvents,
    });

    const response = NextResponse.json({
      success: true,
      forwarded: backendRes.ok,
      firstTouchAttributionId: backendRes.data?.visit?.firstTouchAttributionId || null,
      lastNonDirectAttributionId: backendRes.data?.visit?.lastNonDirectAttributionId || null,
    });

    const isSecureCookie =
      (req.headers.get('x-forwarded-proto') || req.nextUrl.protocol || '').toLowerCase().includes('https');

    response.cookies.set({
      name: ATEEVRA_VISITOR_COOKIE,
      value: visitorId,
      httpOnly: true,
      secure: isSecureCookie,
      sameSite: 'lax',
      path: '/',
      maxAge: VISITOR_COOKIE_MAX_AGE,
    });

    // Refresh 30-minute sliding session TTL
    response.cookies.set({
      name: ATEEVRA_SESSION_COOKIE,
      value: sessionId,
      httpOnly: true,
      secure: isSecureCookie,
      sameSite: 'lax',
      path: '/',
      maxAge: SESSION_COOKIE_MAX_AGE,
    });

    return response;
  } catch {
    return NextResponse.json({ success: false, error: 'COLLECT_ERROR' }, { status: 200 });
  }
}
