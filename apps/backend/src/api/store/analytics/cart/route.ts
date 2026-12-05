import type { MedusaRequest, MedusaResponse } from '@medusajs/framework/http';
import { AnalyticsEngine } from '../../../../modules/analytics/service';
import { verifyAnalyticsS2SRequest } from '../../../../modules/analytics/s2s-auth';

export const AUTHENTICATE = false;

export async function POST(req: MedusaRequest, res: MedusaResponse): Promise<void> {
  if (!verifyAnalyticsS2SRequest(req, res)) return;

  try {
    const body = (req.body || {}) as {
      cartId?: string;
      visitorId?: string | null;
      sessionId?: string | null;
      customerId?: string | null;
      sourceCartId?: string | null;
    };
    if (!body.cartId) {
      res.status(400).json({ success: false, error: 'MISSING_CART_ID' });
      return;
    }

    await AnalyticsEngine.linkCartAttribution({
      cartId: body.cartId,
      visitorId: body.visitorId,
      sessionId: body.sessionId,
      customerId: body.customerId,
      sourceCartId: body.sourceCartId,
    });

    res.status(200).json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'CART_LINK_FAILED' });
  }
}
