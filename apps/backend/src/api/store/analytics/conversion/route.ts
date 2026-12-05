import type { MedusaRequest, MedusaResponse } from '@medusajs/framework/http';
import { AnalyticsEngine } from '../../../../modules/analytics/service';
import { verifyAnalyticsS2SRequest } from '../../../../modules/analytics/s2s-auth';

export const AUTHENTICATE = false;

export async function POST(req: MedusaRequest, res: MedusaResponse): Promise<void> {
  if (!verifyAnalyticsS2SRequest(req, res)) return;

  try {
    const body = req.body as any;
    if (!body || !body.orderId || typeof body.revenueInr !== 'number') {
      res.status(400).json({ success: false, error: 'INVALID_CONVERSION_PAYLOAD' });
      return;
    }

    const result = await AnalyticsEngine.recordOrderConversion(body);
    res.status(200).json({ success: true, ...result });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'CONVERSION_RECORD_FAILED' });
  }
}
