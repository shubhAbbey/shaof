import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '../../../../lib/auth/auth-guard';
import { SessionService } from '../../../../lib/auth/session-service';
import { MedusaCartService } from '../../../../lib/cart/medusa-cart-service';
import { CART_COOKIE_NAME } from '@ecom/types';

export const dynamic = 'force-dynamic';

/**
 * GET /api/checkout/methods
 * Read-only authenticated BFF endpoint returning backend-confirmed payment methods
 * and COD availability for the active cart/customer context.
 */
export async function GET(req: NextRequest) {
  try {
    const authResult = await requireAuth(req);
    if (!authResult.authorized) {
      return authResult.response;
    }

    const customer = authResult.customer;
    let cartId = req.cookies.get(CART_COOKIE_NAME)?.value;

    if (!cartId) {
      cartId = (await SessionService.getCustomerActiveCartId(customer.id)) || undefined;
    }

    const cart = cartId ? await MedusaCartService.getCart(cartId).catch(() => null) : null;
    const isCodEnabled = process.env.COD_ENABLED !== 'false';
    const hasCartItems = Boolean(cart && cart.items && cart.items.length > 0);
    const codAvailable = isCodEnabled && hasCartItems;

    const methods = [
      {
        id: 'razorpay' as const,
        available: hasCartItems,
        subMethods: ['upi', 'card', 'netbanking'] as const,
      },
      {
        id: 'cod' as const,
        available: codAvailable,
      },
    ];

    const response = NextResponse.json({
      success: true,
      methods,
      codAvailable,
      currencyCode: cart?.currencyCode || 'INR',
      cartTotal: cart?.total ?? 0,
    });

    response.headers.set('Cache-Control', 'private, no-cache, no-store, must-revalidate');
    return response;
  } catch (error: any) {
    console.error('[GET /api/checkout/methods] Error:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'INTERNAL_SERVER_ERROR',
        message: error?.message || 'Failed to load payment methods',
      },
      { status: 500 }
    );
  }
}
