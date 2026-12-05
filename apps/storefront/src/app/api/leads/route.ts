import { NextRequest, NextResponse } from 'next/server';
import { sanitizeUrlForAnalytics, type LeadType } from '@ecom/types';
import {
  extractAnalyticsContextFromRequest,
  forwardLeadSubmission,
} from '../../../lib/analytics/server-analytics';
import { getRedisClient } from '../../../lib/auth/redis-client';
import { SessionService, SESSION_COOKIE_NAME } from '../../../lib/auth/session-service';

const ALLOWED_LEAD_TYPES = new Set<LeadType>([
  'newsletter_subscription',
  'sales_enquiry',
  'quotation_request',
]);

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      req.headers.get('x-real-ip') ||
      '127.0.0.1';

    try {
      const redis = getRedisClient();
      const key = `ratelimit:ip:${ip}:leads`;
      const count = await redis.incr(key);
      if (count === 1) await redis.expire(key, 60);
      if (count > 15) {
        return NextResponse.json(
          { success: false, message: 'Too many requests. Please try again in a minute.' },
          { status: 429 }
        );
      }
    } catch {
      // allow if Redis is unavailable
    }

    const body = (await req.json().catch(() => ({}))) as {
      leadType?: LeadType;
      email?: string;
      phone?: string;
      name?: string;
      message?: string;
      marketingOptIn?: boolean;
      landingUrl?: string;
      referrerUrl?: string;
    };

    const leadType: LeadType =
      body.leadType && ALLOWED_LEAD_TYPES.has(body.leadType)
        ? body.leadType
        : 'sales_enquiry';

    const cleanEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const cleanPhone = typeof body.phone === 'string' ? body.phone.trim() : '';

    if (leadType === 'newsletter_subscription') {
      if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return NextResponse.json(
          { success: false, error: 'INVALID_EMAIL', message: 'Please enter a valid email address.' },
          { status: 400 }
        );
      }
      if (body.marketingOptIn !== true) {
        return NextResponse.json(
          {
            success: false,
            error: 'MARKETING_OPT_IN_REQUIRED',
            message: 'Please tick the subscription consent box to subscribe to updates.',
          },
          { status: 400 }
        );
      }
    } else if (!cleanEmail && !cleanPhone) {
      return NextResponse.json(
        {
          success: false,
          error: 'MISSING_CONTACT',
          message: 'Please provide an email address or phone number.',
        },
        { status: 400 }
      );
    }

    const { visitorId, sessionId } = extractAnalyticsContextFromRequest(req);
    let customerId: string | null = null;
    try {
      const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
      if (token) {
        const s = await SessionService.getSession(token);
        customerId = s?.id || null;
      }
    } catch {
      customerId = null;
    }

    const safeLanding = sanitizeUrlForAnalytics(body.landingUrl || req.headers.get('referer') || '/');

    const forwarded = await forwardLeadSubmission({
      leadType,
      email: cleanEmail || undefined,
      phone: cleanPhone || undefined,
      name: typeof body.name === 'string' ? body.name.trim().slice(0, 120) : undefined,
      marketingOptIn: Boolean(body.marketingOptIn),
      visitorId,
      sessionId,
      customerId,
      landingUrl: safeLanding.pathOnly,
      referrerUrl: body.referrerUrl || null,
      metadata: {
        hasMessage: Boolean(body.message && String(body.message).trim().length > 0),
        sourceForm: leadType === 'newsletter_subscription' ? 'footer_newsletter' : 'api_lead',
      },
    });

    if (!forwarded.ok) {
      return NextResponse.json(
        { success: false, message: 'Unable to record request at this moment.' },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        leadType,
        leadId: forwarded.data?.leadId || null,
        message:
          leadType === 'newsletter_subscription'
            ? 'Thank you for subscribing to ATEEVRA updates.'
            : 'Thank you. Your enquiry has been received.',
      },
      { status: 201 }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || 'Lead submission failed' },
      { status: 500 }
    );
  }
}
