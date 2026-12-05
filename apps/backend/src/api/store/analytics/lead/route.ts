import type { MedusaRequest, MedusaResponse } from '@medusajs/framework/http';
import type { LeadType } from '@ecom/types';
import { AnalyticsEngine } from '../../../../modules/analytics/service';
import { verifyAnalyticsS2SRequest } from '../../../../modules/analytics/s2s-auth';

export const AUTHENTICATE = false;

const VALID_LEAD_TYPES = new Set<LeadType>(['newsletter_subscription', 'sales_enquiry', 'quotation_request']);

export async function POST(req: MedusaRequest, res: MedusaResponse): Promise<void> {
  if (!verifyAnalyticsS2SRequest(req, res)) return;

  try {
    const body = (req.body || {}) as {
      leadType?: LeadType;
      email?: string;
      phone?: string;
      name?: string;
      marketingOptIn?: boolean;
      visitorId?: string | null;
      sessionId?: string | null;
      customerId?: string | null;
      landingUrl?: string | null;
      referrerUrl?: string | null;
      metadata?: Record<string, unknown>;
    };

    if (!body.leadType || !VALID_LEAD_TYPES.has(body.leadType)) {
      res.status(400).json({ success: false, error: 'INVALID_LEAD_TYPE' });
      return;
    }

    const recorded = await AnalyticsEngine.recordLead({
      leadType: body.leadType,
      email: body.email,
      phone: body.phone,
      name: body.name,
      marketingOptIn: Boolean(body.marketingOptIn),
      visitorId: body.visitorId,
      sessionId: body.sessionId,
      customerId: body.customerId,
      landingUrl: body.landingUrl,
      referrerUrl: body.referrerUrl,
      metadata: body.metadata,
    });

    res.status(201).json({ success: true, ...recorded });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'LEAD_RECORD_FAILED' });
  }
}
