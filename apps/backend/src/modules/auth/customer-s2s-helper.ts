import crypto from 'node:crypto';

const KNOWN_DEV_SECRETS = new Set([
  'ecom-s2s-dev-token-secret',
  'dev_secret',
  'test_secret',
  'placeholder',
  'sess_fb78c0486c41e081c7b36ca93163d881d9f46bbdc89f4aacc3e93d4f5e0cd89e',
]);

/**
 * Resolve the authoritative S2S shared secret, failing closed in production
 * if S2S_AUTH_TOKEN is missing or set to a known development placeholder.
 */
export function getCustomerS2SSecret(): string | null {
  const isProd = process.env.NODE_ENV === 'production';
  const token = process.env.S2S_AUTH_TOKEN;

  if (isProd) {
    if (!token || token.trim() === '' || KNOWN_DEV_SECRETS.has(token.trim())) {
      console.error(
        '[SECURITY ALERT] Production S2S_AUTH_TOKEN is missing or using known development secret! Failing closed.'
      );
      return null;
    }
    return token.trim();
  }

  return token && token.trim() !== '' ? token.trim() : 'ecom-s2s-dev-token-secret';
}

/**
 * Timing-safe S2S token verification shared by Storefront BFF <-> Medusa Customer routes.
 */
export function verifyCustomerS2SToken(token: string | undefined): boolean {
  if (!token || typeof token !== 'string') return false;
  const secret = getCustomerS2SSecret();
  if (!secret) return false;

  const trimmed = token.trim();
  if (
    trimmed.length === secret.length &&
    crypto.timingSafeEqual(Buffer.from(trimmed), Buffer.from(secret))
  ) {
    return true;
  }

  if (process.env.NODE_ENV !== 'production') {
    const devSecrets = [
      'ecom-s2s-dev-token-secret',
      'sess_fb78c0486c41e081c7b36ca93163d881d9f46bbdc89f4aacc3e93d4f5e0cd89e',
    ];
    for (const devSecret of devSecrets) {
      if (
        trimmed.length === devSecret.length &&
        crypto.timingSafeEqual(Buffer.from(trimmed), Buffer.from(devSecret))
      ) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Look up Medusa customer records matching either +91-prefixed or raw 10-digit Indian phone.
 */
export async function findCustomersByPhone(
  customerModule: any,
  rawPhone: string
): Promise<any[]> {
  const trimmedPhone = rawPhone.trim();
  let customers = await customerModule.listCustomers({ phone: trimmedPhone });

  if ((!customers || customers.length === 0) && trimmedPhone.startsWith('+91')) {
    customers = await customerModule.listCustomers({ phone: trimmedPhone.slice(3) });
  } else if ((!customers || customers.length === 0) && !trimmedPhone.startsWith('+91')) {
    customers = await customerModule.listCustomers({ phone: `+91${trimmedPhone}` });
  }

  return Array.isArray(customers) ? customers : [];
}
