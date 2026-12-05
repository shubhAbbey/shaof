import type { MedusaRequest, MedusaResponse } from '@medusajs/framework/http';
import { requireTenantAuth } from '../../../../../middlewares/tenant-auth';
import { getAnalyticsPool } from '../../../../../../modules/analytics/service';
import { processGa4OutboxBatch } from '../../../../../../modules/analytics/ga4-outbox';

export const AUTHENTICATE = false;

export const POST = requireTenantAuth(
  { boundary: 'admin', requireMfa: true },
  async (_req: MedusaRequest, res: MedusaResponse): Promise<void> => {
    try {
      const result = await processGa4OutboxBatch(getAnalyticsPool(), { limit: 50 });
      res.status(200).json({ success: true, ...result });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err?.message || 'OUTBOX_FLUSH_FAILED' });
    }
  }
);
