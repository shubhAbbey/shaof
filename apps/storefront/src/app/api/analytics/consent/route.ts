import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import {
  ATEEVRA_CONSENT_COOKIE,
  ATEEVRA_SESSION_COOKIE,
  ATEEVRA_VISITOR_COOKIE,
  CONSENT_COOKIE_MAX_AGE,
  CONSENT_VERSION,
  SESSION_COOKIE_MAX_AGE,
  VISITOR_COOKIE_MAX_AGE,
  type ConsentPreferencesDto,
} from '@ecom/types';
import {
  extractAnalyticsContextFromRequest,
  forwardConsentUpdate,
  parseConsentCookieValue,
} from '../../../../lib/analytics/server-analytics';

export async function GET(req: NextRequest) {
  const consent = parseConsentCookieValue(req.cookies.get(ATEEVRA_CONSENT_COOKIE)?.value);
  return NextResponse.json({ success: true, consent });
}

function isHttpsRequest(req: NextRequest): boolean {
  const proto = req.headers.get('x-forwarded-proto') || req.nextUrl.protocol || '';
  return proto.toLowerCase().includes('https');
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      analytics?: boolean;
      marketing?: boolean;
    };

    const existingCtx = extractAnalyticsContextFromRequest(req);
    const analyticsGranted = Boolean(body.analytics);
    const marketingGranted = Boolean(body.marketing);

    const nextConsent: ConsentPreferencesDto = {
      analytics: analyticsGranted,
      marketing: marketingGranted,
      decisionMade: true,
      decisionTimestamp: new Date().toISOString(),
      version: CONSENT_VERSION,
    };

    const isSecureCookie = isHttpsRequest(req);
    const res = NextResponse.json({ success: true, consent: nextConsent });

    res.cookies.set({
      name: ATEEVRA_CONSENT_COOKIE,
      value: encodeURIComponent(JSON.stringify(nextConsent)),
      httpOnly: false, // Read cleanly by Consent Mode initializer without leaking PII
      secure: isSecureCookie,
      sameSite: 'lax',
      path: '/',
      maxAge: CONSENT_COOKIE_MAX_AGE,
    });

    const prevVisitorId = req.cookies.get(ATEEVRA_VISITOR_COOKIE)?.value;

    if (!analyticsGranted) {
      // Strictly revoke and purge persistent visitor & session cookies on reject / withdraw
      res.cookies.delete(ATEEVRA_VISITOR_COOKIE);
      res.cookies.delete(ATEEVRA_SESSION_COOKIE);
      if (prevVisitorId) {
        void forwardConsentUpdate({
          visitorId: prevVisitorId,
          analytics: false,
          marketing: marketingGranted,
          version: CONSENT_VERSION,
        });
      }
    } else {
      const vid = prevVisitorId || existingCtx.visitorId || `vis_${crypto.randomUUID()}`;
      const sid = req.cookies.get(ATEEVRA_SESSION_COOKIE)?.value || existingCtx.sessionId || `ses_${crypto.randomUUID()}`;

      res.cookies.set({
        name: ATEEVRA_VISITOR_COOKIE,
        value: vid,
        httpOnly: true,
        secure: isSecureCookie,
        sameSite: 'lax',
        path: '/',
        maxAge: VISITOR_COOKIE_MAX_AGE,
      });

      res.cookies.set({
        name: ATEEVRA_SESSION_COOKIE,
        value: sid,
        httpOnly: true,
        secure: isSecureCookie,
        sameSite: 'lax',
        path: '/',
        maxAge: SESSION_COOKIE_MAX_AGE,
      });

      void forwardConsentUpdate({
        visitorId: vid,
        analytics: true,
        marketing: marketingGranted,
        version: CONSENT_VERSION,
      });
    }

    return res;
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || 'Failed to update consent preferences' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const prevVisitorId = req.cookies.get(ATEEVRA_VISITOR_COOKIE)?.value;
  const withdrawn: ConsentPreferencesDto = {
    analytics: false,
    marketing: false,
    decisionMade: false,
    decisionTimestamp: new Date().toISOString(),
    version: CONSENT_VERSION,
  };

  if (prevVisitorId) {
    void forwardConsentUpdate({
      visitorId: prevVisitorId,
      analytics: false,
      marketing: false,
      version: CONSENT_VERSION,
    });
  }

  const res = NextResponse.json({ success: true, consent: withdrawn });
  res.cookies.delete(ATEEVRA_CONSENT_COOKIE);
  res.cookies.delete(ATEEVRA_VISITOR_COOKIE);
  res.cookies.delete(ATEEVRA_SESSION_COOKIE);
  return res;
}
