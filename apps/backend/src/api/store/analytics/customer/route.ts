import type { MedusaRequest, MedusaResponse } from '@medusajs/framework/http';
import { AnalyticsEngine } from '../../../../modules/analytics/service';
import { verifyAnalyticsS2SRequest } from '../../../../modules/analytics/s2s-auth';

export const AUTHENTICATE = false;

export async function POST(req: MedusaRequest, res: MedusaResponse): Promise<void> {
  if (!verifyAnalyticsS2SRequest(req, res)) return;

  try {
    const body = (req.body || {}) as {
      customerId?: string;
      visitorId?: string | null;
      sessionId?: string | null;
      isNewRegistration?: boolean;
    };
    if (!body.customerId) {
      res.status(400).json({ success: false, error: 'MISSING_CUSTOMER_ID' });
      return;
    }

    await AnalyticsEngine.linkCustomerRegistration({
      customerId: body.customerId,
      visitorId: body.visitorId,
      sessionId: body.sessionId,
      isNewRegistration: Boolean(body.isNewRegistration),
    });

    res.status(200).json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'CUSTOMER_LINK_FAILED' });
  }
}
