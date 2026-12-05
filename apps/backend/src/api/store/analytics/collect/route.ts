import type { MedusaRequest, MedusaResponse } from '@medusajs/framework/http';
import { AnalyticsEngine } from '../../../../modules/analytics/service';
import { verifyAnalyticsS2SRequest } from '../../../../modules/analytics/s2s-auth';

export const AUTHENTICATE = false;

export async function POST(req: MedusaRequest, res: MedusaResponse): Promise<void> {
  if (!verifyAnalyticsS2SRequest(req, res)) return;

  try {
    const body = (req.body || {}) as {
      visit?: {
        visitorId: string;
        sessionId: string;
        landingUrl: string;
        referrerUrl?: string | null;
        gaClientId?: string | null;
        gaSessionId?: string | null;
        customerId?: string | null;
        userAgent?: string | null;
        countryCode?: string | null;
        consentAnalytics?: boolean;
        consentMarketing?: boolean;
        consentVersion?: string | null;
        forceNewSessionTouch?: boolean;
      };
      events?: Array<{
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
      }>;
    };

    let visitResult: any = null;
    if (body.visit && body.visit.visitorId && body.visit.sessionId) {
      if (!body.visit.consentAnalytics) {
        res.status(200).json({ success: true, skippedReason: 'NO_ANALYTICS_CONSENT' });
        return;
      }
      visitResult = await AnalyticsEngine.recordVisitAndAttribution({
        ...body.visit,
        consentAnalytics: true,
        consentMarketing: Boolean(body.visit.consentMarketing),
      });
    }

    let insertedEvents = 0;
    if (Array.isArray(body.events) && body.events.length > 0) {
      insertedEvents = await AnalyticsEngine.recordEvents(body.events);
    }

    res.status(200).json({
      success: true,
      visit: visitResult,
      insertedEvents,
    });
  } catch (err: any) {
    console.error('[POST /store/analytics/collect] Error:', err?.message);
    res.status(500).json({ success: false, error: 'ANALYTICS_COLLECT_FAILED' });
  }
}
