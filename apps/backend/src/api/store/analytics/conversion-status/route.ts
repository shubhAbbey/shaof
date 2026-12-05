import type { MedusaRequest, MedusaResponse } from '@medusajs/framework/http';
import { AnalyticsEngine } from '../../../../modules/analytics/service';
import { verifyAnalyticsS2SRequest } from '../../../../modules/analytics/s2s-auth';

export const AUTHENTICATE = false;

export async function POST(req: MedusaRequest, res: MedusaResponse): Promise<void> {
  if (!verifyAnalyticsS2SRequest(req, res)) return;

  try {
    const body = (req.body || {}) as {
      orderId?: string;
      conversionStatus?: 'canceled' | 'refunded' | 'paid' | 'cod_confirmed';
      paymentStatus?: string;
    };
    if (!body.orderId || !body.conversionStatus) {
      res.status(400).json({ success: false, error: 'INVALID_STATUS_UPDATE' });
      return;
    }

    const updated = await AnalyticsEngine.updateOrderConversionStatus(
      body.orderId,
      body.conversionStatus,
      body.paymentStatus
    );
    res.status(200).json({ success: true, updated });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'CONVERSION_STATUS_UPDATE_FAILED' });
  }
}
