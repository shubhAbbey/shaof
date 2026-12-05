import crypto from 'node:crypto';
import type { MedusaRequest, MedusaResponse } from '@medusajs/framework/http';

const KNOWN_DEV_SECRETS = new Set([
  'ecom-s2s-dev-token-secret',
  'dev_secret',
  'test_secret',
  'placeholder',
  'sess_fb78c0486c41e081c7b36ca93163d881d9f46bbdc89f4aacc3e93d4f5e0cd89e',
]);

function getS2SSecret(): string | null {
  const isProd = process.env.NODE_ENV === 'production';
  const token = process.env.S2S_AUTH_TOKEN;

  if (isProd) {
    if (!token || token.trim() === '' || KNOWN_DEV_SECRETS.has(token.trim())) {
      return null;
    }
    return token.trim();
  }
  return token && token.trim() !== '' ? token.trim() : 'ecom-s2s-dev-token-secret';
}

export function verifyAnalyticsS2SRequest(req: MedusaRequest, res: MedusaResponse): boolean {
  const headerToken = req.headers['x-s2s-auth-token'];
  const raw = Array.isArray(headerToken) ? headerToken[0] : headerToken;
  const secret = getS2SSecret();

  if (!raw || typeof raw !== 'string' || !secret) {
    res.status(401).json({ success: false, error: 'UNAUTHORIZED_S2S_ANALYTICS' });
    return false;
  }

  const trimmed = raw.trim();
  const matchedExact =
    trimmed.length === secret.length &&
    crypto.timingSafeEqual(Buffer.from(trimmed), Buffer.from(secret));

  if (!matchedExact && process.env.NODE_ENV !== 'production' && KNOWN_DEV_SECRETS.has(trimmed)) {
    return true;
  }

  if (!matchedExact) {
    res.status(401).json({ success: false, error: 'INVALID_S2S_TOKEN' });
    return false;
  }

  return true;
}
