import { MedusaRequest, MedusaResponse } from '@medusajs/framework/http';
import { Modules } from '@medusajs/framework/utils';
import {
  findCustomersByPhone,
  verifyCustomerS2SToken,
} from '../../../../modules/auth/customer-s2s-helper';

/**
 * GET /store/customers/contact?phone=+91XXXXXXXXXX
 * Server-to-Server (S2S) authenticated endpoint used by Storefront BFF OTP delivery
 * to resolve the customer's registered email address for dual-channel (SMS + Email) OTP dispatch.
 *
 * Strictly protected by x-s2s-auth-token; never accessible publicly without valid S2S authorization.
 */
export async function GET(req: MedusaRequest, res: MedusaResponse): Promise<void> {
  const s2sToken = (req.headers['x-s2s-auth-token'] as string) || '';
  if (!verifyCustomerS2SToken(s2sToken)) {
    res.status(401).json({
      success: false,
      exists: false,
      email: null,
      error: 'UNAUTHORIZED',
      message: 'Server-to-server authorization required for customer contact resolution.',
    });
    return;
  }

  const phone = (req.query.phone as string) || (req.query.mobile as string);
  if (!phone || phone.trim() === '') {
    res.status(400).json({
      success: false,
      exists: false,
      email: null,
      error: 'PHONE_REQUIRED',
      message: 'phone query parameter is required',
    });
    return;
  }

  try {
    const customerModule: any = req.scope.resolve(Modules.CUSTOMER);
    const customers = await findCustomersByPhone(customerModule, phone);
    const exists = customers.length > 0;
    const rawEmail = customers.find((c: any) => typeof c?.email === 'string' && c.email.trim())?.email;
    const email = rawEmail ? rawEmail.trim().toLowerCase() : null;

    res.status(200).json({
      success: true,
      exists,
      email,
    });
  } catch (err: any) {
    console.error('[Medusa Store API] GET /store/customers/contact error:', err.message);
    res.status(500).json({
      success: false,
      exists: false,
      email: null,
      error: 'CUSTOMER_CONTACT_LOOKUP_FAILED',
      message: err.message,
    });
  }
}
