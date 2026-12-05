import { MedusaRequest, MedusaResponse } from '@medusajs/framework/http';
import { Modules } from '@medusajs/framework/utils';
import {
  findCustomersByPhone,
  verifyCustomerS2SToken,
} from '../../../../modules/auth/customer-s2s-helper';

/**
 * GET /store/customers/lookup?phone=+91XXXXXXXXXX
 * Look up whether customer exists in Medusa Customer Module by normalized Indian mobile phone.
 *
 * Security Controls (M2-02 Verification):
 * 1. S2S Authorization: Requires S2S server-to-server token header (x-s2s-auth-token) to prevent public account enumeration.
 * 2. Production Fail-Closed: Strictly blocks known development secrets in production environments.
 * 3. ZERO PII LEAKAGE: Returns strictly { success: true, exists: boolean }. Never returns customer records, names, emails, or IDs.
 */
export async function GET(req: MedusaRequest, res: MedusaResponse): Promise<void> {
  const s2sToken = (req.headers['x-s2s-auth-token'] as string) || '';
  if (!verifyCustomerS2SToken(s2sToken)) {
    res.status(401).json({
      success: false,
      exists: false,
      error: 'UNAUTHORIZED',
      message: 'Server-to-server authorization required for customer lookup to prevent public enumeration.',
    });
    return;
  }

  const phone = (req.query.phone as string) || (req.query.mobile as string);

  if (!phone || phone.trim() === '') {
    res.status(400).json({
      success: false,
      exists: false,
      error: 'PHONE_REQUIRED',
      message: 'phone query parameter is required',
    });
    return;
  }

  try {
    const customerModule: any = req.scope.resolve(Modules.CUSTOMER);
    const customers = await findCustomersByPhone(customerModule, phone);
    const exists = customers.length > 0;

    // ZERO PII LEAKAGE: Return strictly exists boolean to prevent customer enumeration
    res.status(200).json({
      success: true,
      exists,
    });
  } catch (err: any) {
    console.error('[Medusa Store API] GET /store/customers/lookup error:', err.message);
    res.status(500).json({
      success: false,
      exists: false,
      error: 'CUSTOMER_LOOKUP_FAILED',
      message: err.message,
    });
  }
}
