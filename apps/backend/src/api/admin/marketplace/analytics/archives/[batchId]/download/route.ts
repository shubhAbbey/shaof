import type { MedusaRequest, MedusaResponse } from '@medusajs/framework/http';
import { requireTenantAuth } from '../../../../../../middlewares/tenant-auth';
import { AnalyticsEngine } from '../../../../../../../modules/analytics/service';

export const AUTHENTICATE = false;

export const GET = requireTenantAuth(
  { boundary: 'admin', requireMfa: true },
  async (req: MedusaRequest, res: MedusaResponse): Promise<void> => {
    try {
      const batchId = req.params?.batchId;
      if (!batchId) {
        res.status(400).json({ success: false, error: 'MISSING_BATCH_ID' });
        return;
      }

      const file = await AnalyticsEngine.getVerifiedArchiveDownload(batchId);
      if (!file) {
        res.status(404).json({ success: false, error: 'ARCHIVE_NOT_FOUND' });
        return;
      }

      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader('Content-Disposition', `attachment; filename="${file.fileName}"`);
      res.setHeader('X-Archive-Sha256', file.fileSha256);
      res.setHeader('Content-Length', String(file.buffer.length));
      res.status(200).send(file.buffer);
    } catch (err: any) {
      res.status(500).json({ success: false, error: err?.message || 'ARCHIVE_DOWNLOAD_FAILED' });
    }
  }
);
