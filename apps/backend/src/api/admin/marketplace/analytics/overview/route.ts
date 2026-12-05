import type { MedusaRequest, MedusaResponse } from '@medusajs/framework/http';
import { requireTenantAuth } from '../../../../middlewares/tenant-auth';
import { AnalyticsEngine } from '../../../../../modules/analytics/service';
import { fetchGa4DataApiSummary } from '../../../../../modules/analytics/ga4-outbox';

export const AUTHENTICATE = false;

export const GET = requireTenantAuth(
  { boundary: 'admin', requireMfa: true },
  async (req: MedusaRequest, res: MedusaResponse): Promise<void> => {
    try {
      const url = new URL(req.url, 'http://localhost');
      const daysParam = Number(url.searchParams.get('days') || '30');
      const days = Number.isFinite(daysParam) ? daysParam : 30;

      const [overview, ga4Summary] = await Promise.all([
        AnalyticsEngine.queryOverview(days),
        fetchGa4DataApiSummary({ days }),
      ]);

      res.status(200).json({
        success: true,
        overview,
        ga4: ga4Summary,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err?.message || 'ANALYTICS_OVERVIEW_FAILED' });
    }
  }
);
