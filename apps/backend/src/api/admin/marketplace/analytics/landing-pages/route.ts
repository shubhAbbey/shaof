import type { MedusaRequest, MedusaResponse } from '@medusajs/framework/http';
import { requireTenantAuth } from '../../../../middlewares/tenant-auth';
import { AnalyticsEngine } from '../../../../../modules/analytics/service';

export const AUTHENTICATE = false;

export const GET = requireTenantAuth(
  { boundary: 'admin', requireMfa: true },
  async (req: MedusaRequest, res: MedusaResponse): Promise<void> => {
    try {
      const url = new URL(req.url, 'http://localhost');
      const daysParam = Number(url.searchParams.get('days') || '30');
      const rows = await AnalyticsEngine.queryLandingPages(Number.isFinite(daysParam) ? daysParam : 30);
      res.status(200).json({ success: true, rows });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err?.message || 'ANALYTICS_LANDING_PAGES_FAILED' });
    }
  }
);
