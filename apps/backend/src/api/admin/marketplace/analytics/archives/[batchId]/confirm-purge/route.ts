import type { MedusaRequest, MedusaResponse } from '@medusajs/framework/http';
import { requireTenantAuth } from '../../../../../../middlewares/tenant-auth';
import { AnalyticsEngine } from '../../../../../../../modules/analytics/service';

export const AUTHENTICATE = false;

export const POST = requireTenantAuth(
  { boundary: 'admin', requireMfa: true },
  async (req: MedusaRequest & { tenantContext?: any }, res: MedusaResponse): Promise<void> => {
    try {
      const batchId = req.params?.batchId;
      if (!batchId) {
        res.status(400).json({ success: false, error: 'MISSING_BATCH_ID' });
        return;
      }

      const adminId = req.tenantContext?.userId || 'super_admin';
      const result = await AnalyticsEngine.confirmPurgeArchiveBatch(batchId, adminId);
      if (!result.purged) {
        res.status(404).json({ success: false, error: 'ARCHIVE_BATCH_NOT_FOUND' });
        return;
      }

      res.status(200).json({ success: true, ...result });
    } catch (err: any) {
      const status = String(err?.message || '').includes('DOWNLOAD_REQUIRED_BEFORE_PURGE') ? 409 : 500;
      res.status(status).json({ success: false, error: err?.message || 'ARCHIVE_PURGE_FAILED' });
    }
  }
);
