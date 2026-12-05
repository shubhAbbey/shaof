import type { MedusaRequest, MedusaResponse } from '@medusajs/framework/http';
import { AnalyticsEngine } from '../../../../modules/analytics/service';
import { verifyAnalyticsS2SRequest } from '../../../../modules/analytics/s2s-auth';

export const AUTHENTICATE = false;

export async function POST(req: MedusaRequest, res: MedusaResponse): Promise<void> {
  if (!verifyAnalyticsS2SRequest(req, res)) return;

  try {
    const body = (req.body || {}) as {
      visitorId?: string;
      analytics?: boolean;
      marketing?: boolean;
      version?: string;
    };

    if (!body.visitorId) {
      res.status(400).json({ success: false, error: 'MISSING_VISITOR_ID' });
      return;
    }

    await AnalyticsEngine.withdrawVisitorConsent(body.visitorId, {
      analytics: Boolean(body.analytics),
      marketing: Boolean(body.marketing),
      version: body.version,
    });

    res.status(200).json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'CONSENT_UPDATE_FAILED' });
  }
}
