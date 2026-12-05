/**
 * ATEEVRA — Shared Marketing Attribution, Consent, GA4 & First-Party Analytics Contracts
 * Used uniformly across @ecom/storefront and @ecom/backend.
 */

export const ATEEVRA_VISITOR_COOKIE = 'ateevra_vid';
export const ATEEVRA_SESSION_COOKIE = 'ateevra_sid';
export const ATEEVRA_CONSENT_COOKIE = 'ateevra_consent';
export const ATEEVRA_ATTR_COOKIE = 'ateevra_attr';

export const VISITOR_COOKIE_MAX_AGE = 365 * 24 * 60 * 60; // 365 days
export const SESSION_COOKIE_MAX_AGE = 30 * 60; // 30 minutes sliding inactivity window
export const CONSENT_COOKIE_MAX_AGE = 365 * 24 * 60 * 60; // 1 year consent choice retention
export const ATTR_COOKIE_MAX_AGE = 90 * 24 * 60 * 60; // 90 days first-touch window

export const CONSENT_VERSION = '2026-12-v1';

export interface ConsentPreferencesDto {
  analytics: boolean;
  marketing: boolean;
  decisionMade: boolean;
  decisionTimestamp: string | null;
  version: string;
}

export const DEFAULT_CONSENT_PREFERENCES: ConsentPreferencesDto = {
  analytics: false,
  marketing: false,
  decisionMade: false,
  decisionTimestamp: null,
  version: CONSENT_VERSION,
};

export interface GoogleConsentModeState {
  analytics_storage: 'granted' | 'denied';
  ad_storage: 'granted' | 'denied';
  ad_user_data: 'granted' | 'denied';
  ad_personalization: 'granted' | 'denied';
}

export function toGoogleConsentModeState(consent: ConsentPreferencesDto): GoogleConsentModeState {
  return {
    analytics_storage: consent.analytics ? 'granted' : 'denied',
    ad_storage: consent.marketing ? 'granted' : 'denied',
    ad_user_data: consent.marketing ? 'granted' : 'denied',
    ad_personalization: consent.marketing ? 'granted' : 'denied',
  };
}

export const UTM_PARAM_KEYS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_id',
  'utm_term',
  'utm_content',
  'utm_source_platform',
  'utm_creative_format',
  'utm_marketing_tactic',
] as const;

export type UtmParamKey = (typeof UTM_PARAM_KEYS)[number];

export const AD_CLICK_ID_KEYS = [
  'gclid',
  'gbraid',
  'wbraid',
  'fbclid',
  'ttclid',
  'msclkid',
  'li_fat_id',
  'twclid',
  'ref',
  'aff_id',
] as const;

export type AdClickIdKey = (typeof AD_CLICK_ID_KEYS)[number];

export interface UtmParametersDto {
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_id: string | null;
  utm_term: string | null;
  utm_content: string | null;
  utm_source_platform: string | null;
  utm_creative_format: string | null;
  utm_marketing_tactic: string | null;
}

export type AdClickIdsDto = Partial<Record<AdClickIdKey, string>>;

export type TouchClassification =
  | 'explicit_utm'
  | 'click_id_only'
  | 'organic_search'
  | 'organic_social'
  | 'referral'
  | 'direct';

export interface ParsedAttributionTouch {
  utm: UtmParametersDto;
  clickIds: AdClickIdsDto;
  hasExplicitUtm: boolean;
  hasClickId: boolean;
  isDirect: boolean;
  classification: TouchClassification;
  resolvedSource: string;
  resolvedMedium: string;
  resolvedCampaign: string | null;
  landingUrl: string;
  landingPath: string;
  referrerUrl: string | null;
  referrerHost: string | null;
}

const SENSITIVE_QUERY_KEYS = new Set([
  'token',
  'access_token',
  'refresh_token',
  'otp',
  'email',
  'phone',
  'mobile',
  'password',
  'passcode',
  'secret',
  'signature',
  'razorpay_signature',
  'razorpay_payment_id',
  'auth',
  'api_secret',
]);

const SEARCH_REFERRER_HOSTS = [
  'google.',
  'bing.com',
  'search.yahoo.',
  'duckduckgo.com',
  'ecosia.org',
  'search.brave.com',
];

const SOCIAL_REFERRER_MAP: Array<[string, string]> = [
  ['instagram.com', 'instagram'],
  ['l.instagram.com', 'instagram'],
  ['facebook.com', 'facebook'],
  ['l.facebook.com', 'facebook'],
  ['m.facebook.com', 'facebook'],
  ['youtube.com', 'youtube'],
  ['youtu.be', 'youtube'],
  ['linkedin.com', 'linkedin'],
  ['lnkd.in', 'linkedin'],
  ['t.co', 'twitter'],
  ['twitter.com', 'twitter'],
  ['x.com', 'twitter'],
  ['wa.me', 'whatsapp'],
  ['whatsapp.com', 'whatsapp'],
  ['pinterest.', 'pinterest'],
];

const SELF_REFERRER_HOSTS = new Set(['ateevra.com', 'www.ateevra.com', 'ateevra.in', 'www.ateevra.in', 'localhost', '127.0.0.1']);

const MAX_PARAM_LENGTHS: Record<string, number> = {
  utm_source: 128,
  utm_medium: 64,
  utm_campaign: 128,
  utm_id: 64,
  utm_term: 128,
  utm_content: 128,
  utm_source_platform: 64,
  utm_creative_format: 64,
  utm_marketing_tactic: 64,
  click_id: 255,
  url: 2048,
};

/**
 * Normalizes a single UTM token cleanly to lowercase_underscore format without restricting unseen values.
 */
export function normalizeUtmValue(raw: string | null | undefined, key?: UtmParamKey): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[<>"'`;\\]/g, '')
    .replace(/[\s-]+/g, '_')
    .replace(/[^a-z0-9_.:]/g, '')
    .replace(/^_+|_+$/g, '');

  if (!cleaned) return null;
  const maxLen = (key && MAX_PARAM_LENGTHS[key]) || 128;
  return cleaned.slice(0, maxLen);
}

/**
 * Sanitizes platform click identifiers while preserving mixed-case Base64/token characters (`gclid`, `fbclid`).
 */
export function normalizeClickIdValue(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9._~:/-]/g, '');
  if (!cleaned) return null;
  return cleaned.slice(0, MAX_PARAM_LENGTHS.click_id);
}

/**
 * Strips known sensitive/PII query parameters before persisting landing or referrer URLs.
 */
export function sanitizeUrlForAnalytics(rawUrl: string | null | undefined): { fullUrl: string; pathOnly: string } {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return { fullUrl: '/', pathOnly: '/' };
  }
  const trimmed = rawUrl.trim().replace(/[\u0000-\u001F\u007F<>]/g, '');
  if (!trimmed) return { fullUrl: '/', pathOnly: '/' };

  try {
    const parsed = trimmed.startsWith('/') ? new URL(trimmed, 'https://ateevra.com') : new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { fullUrl: '/', pathOnly: '/' };
    }
    for (const key of Array.from(parsed.searchParams.keys())) {
      if (SENSITIVE_QUERY_KEYS.has(key.toLowerCase())) {
        parsed.searchParams.delete(key);
      }
    }
    const qs = parsed.searchParams.toString();
    const pathAndQuery = `${parsed.pathname || '/'}${qs ? `?${qs}` : ''}`;
    const fullUrl = trimmed.startsWith('/') ? pathAndQuery : `${parsed.origin}${pathAndQuery}`;
    return {
      fullUrl: fullUrl.slice(0, MAX_PARAM_LENGTHS.url),
      pathOnly: (parsed.pathname || '/').slice(0, 512),
    };
  } catch {
    return { fullUrl: '/', pathOnly: '/' };
  }
}

function inferClickIdFallback(clickIds: AdClickIdsDto): { source: string; medium: string } | null {
  if (clickIds.gclid || clickIds.gbraid || clickIds.wbraid) {
    return { source: 'google', medium: 'cpc' };
  }
  if (clickIds.fbclid) {
    return { source: 'meta', medium: 'paid_social' };
  }
  if (clickIds.ttclid) {
    return { source: 'tiktok', medium: 'paid_social' };
  }
  if (clickIds.msclkid) {
    return { source: 'bing', medium: 'cpc' };
  }
  if (clickIds.li_fat_id) {
    return { source: 'linkedin', medium: 'paid_social' };
  }
  if (clickIds.twclid) {
    return { source: 'twitter', medium: 'paid_social' };
  }
  if (clickIds.aff_id) {
    return { source: 'affiliate', medium: 'affiliate' };
  }
  if (clickIds.ref) {
    return { source: 'referral', medium: 'referral' };
  }
  return null;
}

function classifyExternalReferrer(referrerUrl: string | null | undefined): {
  host: string | null;
  source: string;
  medium: string;
  classification: TouchClassification;
} {
  if (!referrerUrl || typeof referrerUrl !== 'string') {
    return { host: null, source: '(direct)', medium: '(none)', classification: 'direct' };
  }
  try {
    const parsed = new URL(referrerUrl.trim());
    const host = parsed.hostname.toLowerCase();
    if (!host || SELF_REFERRER_HOSTS.has(host)) {
      return { host: null, source: '(direct)', medium: '(none)', classification: 'direct' };
    }

    for (const [pattern, socialSource] of SOCIAL_REFERRER_MAP) {
      if (host === pattern || host.endsWith(`.${pattern}`) || host.includes(pattern)) {
        return { host, source: socialSource, medium: 'organic_social', classification: 'organic_social' };
      }
    }

    for (const searchPattern of SEARCH_REFERRER_HOSTS) {
      if (host.includes(searchPattern)) {
        const root = searchPattern.replace(/\.$/, '').replace(/^search\./, '');
        return { host, source: root, medium: 'organic', classification: 'organic_search' };
      }
    }

    const cleanSource = host.replace(/^www\./, '').replace(/\.[a-z]{2,}$/i, '').replace(/[^a-z0-9]+/g, '_') || host;
    return { host, source: cleanSource.slice(0, 128), medium: 'referral', classification: 'referral' };
  } catch {
    return { host: null, source: '(direct)', medium: '(none)', classification: 'direct' };
  }
}

/**
 * Parses an incoming storefront landing URL + optional HTTP referrer into normalized attribution dimensions.
 */
export function parseAttributionFromUrl(
  rawUrl: string,
  referrerUrl?: string | null
): ParsedAttributionTouch {
  const safeLanding = sanitizeUrlForAnalytics(rawUrl);
  const safeRef = referrerUrl ? sanitizeUrlForAnalytics(referrerUrl).fullUrl : null;

  let searchParams = new URLSearchParams();
  try {
    const u = safeLanding.fullUrl.startsWith('/')
      ? new URL(safeLanding.fullUrl, 'https://ateevra.com')
      : new URL(safeLanding.fullUrl);
    searchParams = u.searchParams;
  } catch {
    // empty params fallback
  }

  const utm: UtmParametersDto = {
    utm_source: normalizeUtmValue(searchParams.get('utm_source'), 'utm_source'),
    utm_medium: normalizeUtmValue(searchParams.get('utm_medium'), 'utm_medium'),
    utm_campaign: normalizeUtmValue(searchParams.get('utm_campaign'), 'utm_campaign'),
    utm_id: normalizeUtmValue(searchParams.get('utm_id'), 'utm_id'),
    utm_term: normalizeUtmValue(searchParams.get('utm_term'), 'utm_term'),
    utm_content: normalizeUtmValue(searchParams.get('utm_content'), 'utm_content'),
    utm_source_platform: normalizeUtmValue(searchParams.get('utm_source_platform'), 'utm_source_platform'),
    utm_creative_format: normalizeUtmValue(searchParams.get('utm_creative_format'), 'utm_creative_format'),
    utm_marketing_tactic: normalizeUtmValue(searchParams.get('utm_marketing_tactic'), 'utm_marketing_tactic'),
  };

  const clickIds: AdClickIdsDto = {};
  for (const key of AD_CLICK_ID_KEYS) {
    const val = normalizeClickIdValue(searchParams.get(key));
    if (val) clickIds[key] = val;
  }

  const hasExplicitUtm = Boolean(
    utm.utm_source ||
      utm.utm_medium ||
      utm.utm_campaign ||
      utm.utm_id ||
      utm.utm_term ||
      utm.utm_content ||
      utm.utm_source_platform ||
      utm.utm_creative_format ||
      utm.utm_marketing_tactic
  );
  const hasClickId = Object.keys(clickIds).length > 0;
  const refInfo = classifyExternalReferrer(safeRef);

  if (hasExplicitUtm) {
    const clickFallback = inferClickIdFallback(clickIds);
    return {
      utm,
      clickIds,
      hasExplicitUtm: true,
      hasClickId,
      isDirect: false,
      classification: 'explicit_utm',
      resolvedSource: utm.utm_source || clickFallback?.source || refInfo.source || '(not_set)',
      resolvedMedium: utm.utm_medium || clickFallback?.medium || (refInfo.classification === 'direct' ? '(not_set)' : refInfo.medium),
      resolvedCampaign: utm.utm_campaign || utm.utm_id || null,
      landingUrl: safeLanding.fullUrl,
      landingPath: safeLanding.pathOnly,
      referrerUrl: refInfo.host ? safeRef : null,
      referrerHost: refInfo.host,
    };
  }

  if (hasClickId) {
    const clickFallback = inferClickIdFallback(clickIds) || { source: 'ad_click', medium: 'paid' };
    return {
      utm,
      clickIds,
      hasExplicitUtm: false,
      hasClickId: true,
      isDirect: false,
      classification: 'click_id_only',
      resolvedSource: clickFallback.source,
      resolvedMedium: clickFallback.medium,
      resolvedCampaign: null,
      landingUrl: safeLanding.fullUrl,
      landingPath: safeLanding.pathOnly,
      referrerUrl: refInfo.host ? safeRef : null,
      referrerHost: refInfo.host,
    };
  }

  return {
    utm,
    clickIds,
    hasExplicitUtm: false,
    hasClickId: false,
    isDirect: refInfo.classification === 'direct',
    classification: refInfo.classification,
    resolvedSource: refInfo.source,
    resolvedMedium: refInfo.medium,
    resolvedCampaign: null,
    landingUrl: safeLanding.fullUrl,
    landingPath: safeLanding.pathOnly,
    referrerUrl: refInfo.host ? safeRef : null,
    referrerHost: refInfo.host,
  };
}

/**
 * Reusable campaign URL builder that preserves existing query parameters, encoding, and hash fragments.
 * Strictly intended for external campaign publishing — never called on internal navigation links.
 */
export function buildPromotionalUrl(
  baseUrl: string,
  utmParams: Partial<UtmParametersDto>
): string {
  const isRelative = baseUrl.startsWith('/');
  const url = isRelative ? new URL(baseUrl, 'https://ateevra.com') : new URL(baseUrl);

  for (const key of UTM_PARAM_KEYS) {
    const normalized = normalizeUtmValue(utmParams[key] ?? null, key);
    if (normalized) {
      url.searchParams.set(key, normalized);
    }
  }

  if (isRelative) {
    return `${url.pathname}${url.search}${url.hash}`;
  }
  return url.toString();
}

export type AnalyticsEventName =
  | 'page_view'
  | 'view_item_list'
  | 'select_item'
  | 'view_item'
  | 'search'
  | 'add_to_cart'
  | 'remove_from_cart'
  | 'view_cart'
  | 'begin_checkout'
  | 'add_shipping_info'
  | 'add_payment_info'
  | 'purchase'
  | 'sign_up'
  | 'login'
  | 'generate_lead';

export type LeadType = 'newsletter_subscription' | 'sales_enquiry' | 'quotation_request';

export interface LeadSubmissionDto {
  leadType: LeadType;
  email?: string;
  phone?: string;
  name?: string;
  message?: string;
  marketingOptIn: boolean;
  landingPath?: string;
}

export interface AnalyticsOverviewDto {
  rangeDays: number;
  startDate: string;
  endDate: string;
  visitors: {
    totalVisitors: number;
    uniqueVisitors: number;
    sessions: number;
    newCustomers: number;
    returningCustomers: number;
  };
  funnel: {
    leadsGenerated: number;
    newsletterSubscribers: number;
    addToCartEvents: number;
    checkoutInitiations: number;
    totalOrders: number;
    confirmedPurchases: number;
    codOrders: number;
    canceledOrRefundedOrders: number;
  };
  revenue: {
    grossRevenueInr: number;
    confirmedRevenueInr: number;
    codPendingRevenueInr: number;
    averageOrderValueInr: number;
    conversionRatePct: number;
    cartAbandonmentRatePct: number;
  };
  ga4Outbox: {
    pendingCount: number;
    sentCount: number;
    failedRetryCount: number;
    deadLetterCount: number;
  };
  retention: {
    hotWindowDays: number;
    eligibleForArchiveCount: number;
    pendingDownloadBatches: number;
  };
}

export interface AnalyticsAcquisitionRowDto {
  source: string;
  medium: string;
  campaign: string;
  sourcePlatform: string;
  content: string;
  tactic: string;
  deviceCategory: string;
  countryCode: string;
  visitors: number;
  sessions: number;
  leads: number;
  registrations: number;
  orders: number;
  confirmedRevenueInr: number;
  conversionRatePct: number;
}

export interface AnalyticsCampaignRowDto {
  campaignId: string;
  campaignName: string;
  source: string;
  medium: string;
  visitors: number;
  sessions: number;
  leads: number;
  newsletterSubscribers: number;
  registeredCustomers: number;
  addToCartCount: number;
  checkoutInitiations: number;
  confirmedOrders: number;
  revenueInr: number;
  averageOrderValueInr: number;
  conversionRatePct: number;
  adSpendInr: number | null;
  roas: number | null;
  cpaInr: number | null;
  cplInr: number | null;
  spendAvailable: boolean;
}

export interface AnalyticsLandingPageRowDto {
  landingPath: string;
  visitors: number;
  sessions: number;
  leads: number;
  orders: number;
  revenueInr: number;
  conversionRatePct: number;
  isHighTrafficLowConversion: boolean;
}

export interface AnalyticsConversionRowDto {
  id: string;
  conversionType: string;
  orderId: string | null;
  orderSource: string | null;
  leadId: string | null;
  customerId: string | null;
  paymentProvider: string | null;
  paymentStatus: string | null;
  conversionStatus: string;
  revenueInr: number;
  currency: 'INR';
  firstTouchSource: string;
  firstTouchMedium: string;
  firstTouchCampaign: string;
  lastTouchSource: string;
  lastTouchMedium: string;
  lastTouchCampaign: string;
  sessionSource: string;
  sessionMedium: string;
  sessionCampaign: string;
  convertedAt: string;
}

export interface ArchiveBatchDto {
  id: string;
  batchLabel: string;
  cutoffBeforeDate: string;
  fileName: string;
  fileSha256: string;
  fileSizeBytes: number;
  rowCounts: {
    events: number;
    sessions: number;
    attributions: number;
    conversions: number;
    leads: number;
    rollupsCreated: number;
  };
  status: 'READY_FOR_DOWNLOAD' | 'DOWNLOADED_PENDING_CONFIRM' | 'PURGED_AFTER_DOWNLOAD' | 'FAILED';
  downloadCount: number;
  lastDownloadedAt: string | null;
  purgedAt: string | null;
  createdAt: string;
}
