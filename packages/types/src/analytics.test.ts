import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_CONSENT_PREFERENCES,
  toGoogleConsentModeState,
  parseAttributionFromUrl,
  buildPromotionalUrl,
  sanitizeUrlForAnalytics,
} from './analytics';

describe('@ecom/types Analytics & Attribution Utilities', () => {
  it('enforces explicit opt-in consent defaults (Consent Mode v2 denied by default)', () => {
    assert.equal(DEFAULT_CONSENT_PREFERENCES.analytics, false);
    assert.equal(DEFAULT_CONSENT_PREFERENCES.marketing, false);
    assert.equal(DEFAULT_CONSENT_PREFERENCES.decisionMade, false);

    assert.deepEqual(toGoogleConsentModeState(DEFAULT_CONSENT_PREFERENCES), {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });

    assert.deepEqual(
      toGoogleConsentModeState({
        ...DEFAULT_CONSENT_PREFERENCES,
        analytics: true,
        marketing: false,
        decisionMade: true,
      }),
      {
        analytics_storage: 'granted',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
      }
    );
  });

  it('parses all 9 UTM params, separates click IDs, and normalizes lowercase underscores', () => {
    const parsed = parseAttributionFromUrl(
      'https://ateevra.com/product/banarasi-saree?utm_source=Instagram&utm_medium=Paid-Social&utm_campaign=Winter+Collection+2026&utm_id=Camp_001&utm_term=Silk+Sarees&utm_content=Reel+01&utm_source_platform=Meta&utm_creative_format=Video&utm_marketing_tactic=Retargeting&fbclid=IwAR_abc123&sort=price_asc',
      'https://l.instagram.com/?e=test'
    );

    assert.equal(parsed.classification, 'explicit_utm');
    assert.equal(parsed.isDirect, false);
    assert.equal(parsed.utm.utm_source, 'instagram');
    assert.equal(parsed.utm.utm_medium, 'paid_social');
    assert.equal(parsed.utm.utm_campaign, 'winter_collection_2026');
    assert.equal(parsed.utm.utm_id, 'camp_001');
    assert.equal(parsed.utm.utm_term, 'silk_sarees');
    assert.equal(parsed.utm.utm_content, 'reel_01');
    assert.equal(parsed.utm.utm_source_platform, 'meta');
    assert.equal(parsed.utm.utm_creative_format, 'video');
    assert.equal(parsed.utm.utm_marketing_tactic, 'retargeting');
    assert.equal(parsed.clickIds.fbclid, 'IwAR_abc123');
    assert.equal((parsed.utm as any).fbclid, undefined);
    assert.ok(parsed.landingUrl.includes('sort=price_asc'));
  });

  it('handles partial UTMs and ad click IDs cleanly without rejecting', () => {
    const partial = parseAttributionFromUrl('/sale/all?utm_source=whatsapp&utm_campaign=flash_sale');
    assert.equal(partial.hasExplicitUtm, true);
    assert.equal(partial.resolvedSource, 'whatsapp');
    assert.equal(partial.utm.utm_medium, null);
    assert.equal(partial.resolvedCampaign, 'flash_sale');

    const gclidOnly = parseAttributionFromUrl('/category/women?gclid=CjwKCAiA123');
    assert.equal(gclidOnly.classification, 'click_id_only');
    assert.equal(gclidOnly.resolvedSource, 'google');
    assert.equal(gclidOnly.resolvedMedium, 'cpc');
    assert.equal(gclidOnly.clickIds.gclid, 'CjwKCAiA123');
  });

  it('preserves existing query params/fragments in buildPromotionalUrl and strips PII from URLs', () => {
    const built = buildPromotionalUrl('https://ateevra.com/search?q=kurta&sort=newest#top', {
      utm_source: 'Google',
      utm_medium: 'CPC',
      utm_campaign: 'Kurta Search 2026',
    });
    assert.ok(built.includes('q=kurta'));
    assert.ok(built.includes('sort=newest'));
    assert.ok(built.includes('utm_source=google'));
    assert.ok(built.includes('utm_medium=cpc'));
    assert.ok(built.includes('utm_campaign=kurta_search_2026'));
    assert.ok(built.endsWith('#top'));

    const sanitized = sanitizeUrlForAnalytics('/checkout?orderId=ord_1&otp=123456&email=test@example.com&token=secret');
    assert.ok(sanitized.fullUrl.includes('orderId=ord_1'));
    assert.ok(!sanitized.fullUrl.includes('123456'));
    assert.ok(!sanitized.fullUrl.includes('test@example.com'));
    assert.ok(!sanitized.fullUrl.includes('secret'));
  });

  it('treats self referrals and missing referrers as direct without inventing campaigns', () => {
    const selfRef = parseAttributionFromUrl('/cart', 'https://ateevra.com/product/saree');
    assert.equal(selfRef.isDirect, true);
    assert.equal(selfRef.resolvedSource, '(direct)');
    assert.equal(selfRef.resolvedMedium, '(none)');

    const orgSearch = parseAttributionFromUrl('/collections/women', 'https://www.google.co.in/');
    assert.equal(orgSearch.isDirect, false);
    assert.equal(orgSearch.classification, 'organic_search');
    assert.equal(orgSearch.resolvedSource, 'google');
    assert.equal(orgSearch.resolvedMedium, 'organic');
  });
});
