/**
 * Centralized Environment Configuration
 *
 * Exposes strongly-typed, validated environment variables separating
 * client-accessible public values (NEXT_PUBLIC_*) from server-only secrets.
 */

export interface PublicEnvConfig {
  siteUrl: string;
  siteName: string;
  medusaUrl: string;
  medusaPublishableKey: string;
  strapiUrl: string;
  razorpayKeyId: string;
  ga4MeasurementId: string;
  analyticsEnabled: boolean;
  nodeEnv: string;
  isDevelopment: boolean;
  isProduction: boolean;
  isTest: boolean;
}

export interface ServerEnvConfig extends PublicEnvConfig {
  medusaInternalUrl: string;
  strapiApiToken?: string;
  medusaServerPublishableKey?: string;
  redisUrl?: string;
  smsProvider?: string;
  smsApiKey?: string;
  smsSenderId?: string;
  s2sAuthToken?: string;
}

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME || 'Ateevra';
const MEDUSA_BACKEND_URL = process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || 'http://localhost:9000';
const MEDUSA_INTERNAL_URL =
  typeof window === 'undefined'
    ? process.env.MEDUSA_INTERNAL_URL ||
      process.env.MEDUSA_BACKEND_URL ||
      (process.env.NODE_ENV === 'production' ? 'http://medusa:9000' : 'http://localhost:9000')
    : MEDUSA_BACKEND_URL;
const MEDUSA_PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY ||
  'pk_962772bcd68f09b11833d76684644ae47e3f46059f995ff0c5eeba74d0cc01e3';
const STRAPI_URL =
  process.env.NEXT_PUBLIC_STRAPI_URL ||
  process.env.NEXT_PUBLIC_STRAPI_API_URL ||
  'http://localhost:1337';
const RAZORPAY_KEY_ID = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || 'rzp_test_placeholder';
const GA4_MEASUREMENT_ID = (process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID || '').trim();
const ANALYTICS_ENABLED = process.env.NEXT_PUBLIC_ANALYTICS_ENABLED !== 'false';

const NODE_ENV = process.env.NODE_ENV || 'development';
const isDevelopment = NODE_ENV === 'development';
const isProduction = NODE_ENV === 'production';
const isTest = NODE_ENV === 'test';

export const env: ServerEnvConfig = {
  siteUrl: SITE_URL,
  siteName: SITE_NAME,
  medusaUrl: MEDUSA_BACKEND_URL,
  medusaPublishableKey: MEDUSA_PUBLISHABLE_KEY,
  strapiUrl: STRAPI_URL,
  razorpayKeyId: RAZORPAY_KEY_ID,
  ga4MeasurementId: GA4_MEASUREMENT_ID,
  analyticsEnabled: ANALYTICS_ENABLED,
  nodeEnv: NODE_ENV,
  isDevelopment,
  isProduction,
  isTest,
  // Server-only configuration: Never exposed in browser runtime
  medusaInternalUrl: MEDUSA_INTERNAL_URL,
  strapiApiToken: typeof window === 'undefined' ? process.env.STRAPI_API_TOKEN : undefined,
  medusaServerPublishableKey:
    typeof window === 'undefined'
      ? process.env.MEDUSA_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY
      : undefined,
  redisUrl: typeof window === 'undefined' ? process.env.REDIS_URL || 'redis://localhost:6379' : undefined,
  smsProvider: typeof window === 'undefined' ? process.env.SMS_PROVIDER || 'mock' : undefined,
  smsApiKey: typeof window === 'undefined' ? process.env.SMS_API_KEY : undefined,
  smsSenderId: typeof window === 'undefined' ? process.env.SMS_SENDER_ID : undefined,
  s2sAuthToken:
    typeof window === 'undefined'
      ? process.env.S2S_AUTH_TOKEN && process.env.S2S_AUTH_TOKEN !== 'ecom-s2s-dev-token-secret'
        ? process.env.S2S_AUTH_TOKEN
        : isProduction
          ? undefined
          : 'ecom-s2s-dev-token-secret'
      : undefined,
};

/**
 * Validates availability of required environment variables for the current environment.
 */
export function validateEnvironment(): { isValid: boolean; missing: string[] } {
  const missing: string[] = [];

  if (!SITE_URL) missing.push('NEXT_PUBLIC_SITE_URL');
  if (!MEDUSA_BACKEND_URL) missing.push('NEXT_PUBLIC_MEDUSA_BACKEND_URL');
  if (!STRAPI_URL) missing.push('NEXT_PUBLIC_STRAPI_URL');

  if (isProduction && (!process.env.S2S_AUTH_TOKEN || process.env.S2S_AUTH_TOKEN === 'ecom-s2s-dev-token-secret')) {
    missing.push('S2S_AUTH_TOKEN (production requires strong non-default secret)');
  }

  return {
    isValid: missing.length === 0,
    missing,
  };
}

