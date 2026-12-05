import type { MedusaRequest, MedusaResponse } from '@medusajs/framework/http';
import { requireTenantAuth } from '../../../../middlewares/tenant-auth';
import { AnalyticsEngine } from '../../../../../modules/analytics/service';

export const AUTHENTICATE = false;

export const GET = requireTenantAuth(
  { boundary: 'admin', requireMfa: true },
  async (_req: MedusaRequest, res: MedusaResponse): Promise<void> => {
    try {
      const batches = await AnalyticsEngine.listArchiveBatches();
      res.status(200).json({ success: true, batches });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err?.message || 'ARCHIVE_LIST_FAILED' });
    }
  }
);

export const POST = requireTenantAuth(
  { boundary: 'admin', requireMfa: true },
  async (req: MedusaRequest, res: MedusaResponse): Promise<void> => {
    try {
      const body = (req.body || {}) as { retentionDays?: number };
      const retentionDays = typeof body.retentionDays === 'number' && body.retentionDays >= 1 ? body.retentionDays : 30;
      const batch = await AnalyticsEngine.createRetentionArchiveBatch({ retentionDays });
      if (!batch) {
        res.status(200).json({
          success: true,
          batch: null,
          message: `No unarchived analytics records older than ${retentionDays} days were found.`,
        });
        return;
      }
      res.status(201).json({ success: true, batch });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err?.message || 'ARCHIVE_CREATE_FAILED' });
    }
  }
);
