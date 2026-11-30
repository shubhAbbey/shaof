import type { CmsHeroSection, CmsHeroSlide, CmsHeroCard } from '@ecom/types';

// ============================================================================
// 1. URL Safety & Navigation Validation
// ============================================================================

export interface CtaValidationResult {
  isValid: boolean;
  isExternal: boolean;
  href: string | null;
}

/**
 * Approved internal route prefixes for storefront navigation.
 * Protocol-relative URLs (e.g. "//malicious.com") and fragment-only ("#") are strictly blocked.
 */
const APPROVED_INTERNAL_PREFIXES = [
  '/',
  '/category',
  '/categories',
  '/product',
  '/products',
  '/collection',
  '/collections',
  '/curated',
  '/brand',
  '/brands',
  '/cart',
  '/checkout',
  '/account',
  '/search',
  '/sale',
  '/deals',
  '/offers',
  '/landing',
  '/pages',
  '/page',
  '/campaign',
];

/**
 * Validates a CTA destination URL defensively against strict navigation safety policies:
 * 1. Internal routes must begin with a single '/' and match approved route paths.
 * 2. External destinations require 'https://' and exact hostname allowlisting.
 * 3. Empty allowlist fails closed. No suffix matching or wildcard bypass.
 * 4. Invalid or unsafe URLs return isValid: false and href: null. Never use href="#".
 */
export function validateCtaUrl(
  url?: string | null,
  allowedExternalHosts: string[] = []
): CtaValidationResult {
  if (!url || typeof url !== 'string') {
    return { isValid: false, isExternal: false, href: null };
  }

  const trimmed = url.trim();
  if (trimmed.length === 0 || trimmed === '#') {
    return { isValid: false, isExternal: false, href: null };
  }

  // Block protocol-relative URLs (e.g., "//evil.com")
  if (trimmed.startsWith('//')) {
    return { isValid: false, isExternal: false, href: null };
  }

  // Internal route evaluation
  if (trimmed.startsWith('/')) {
    // Extract base pathname before query or hash
    const pathname = trimmed.split('?')[0].split('#')[0];
    const isApprovedInternal = APPROVED_INTERNAL_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    );

    if (isApprovedInternal) {
      return { isValid: true, isExternal: false, href: trimmed };
    }
    return { isValid: false, isExternal: false, href: null };
  }

  // External URL evaluation
  if (trimmed.startsWith('https://')) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'https:') {
        return { isValid: false, isExternal: true, href: null };
      }

      // Exact hostname match only - NO suffix matching or regex wildcard bypass
      const isAllowed = allowedExternalHosts.some(
        (host) => host.toLowerCase() === parsed.hostname.toLowerCase()
      );

      if (isAllowed) {
        return { isValid: true, isExternal: true, href: parsed.toString() };
      }
      return { isValid: false, isExternal: true, href: null };
    } catch {
      return { isValid: false, isExternal: true, href: null };
    }
  }

  // Reject all other protocols (http, javascript, mailto, etc.)
  return { isValid: false, isExternal: false, href: null };
}

// ============================================================================
// 2. Adapted Data Structures
// ============================================================================

export type HeroDisplayMode = 'modern_slides' | 'legacy_root' | 'brand_editorial';

export interface ValidatedHeroSlide extends CmsHeroSlide {
  validatedCta: CtaValidationResult;
  isEditorialFallback?: boolean;
}

export interface ValidatedHeroCard extends CmsHeroCard {
  validatedCta: CtaValidationResult;
}

export interface AdaptedHeroSection {
  layoutVariant: 'single_banner' | 'three_column';
  slides: ValidatedHeroSlide[];
  leftCards: ValidatedHeroCard[];
  rightCards: ValidatedHeroCard[];
  mode: HeroDisplayMode;
  totalSlides: number;
}

// ============================================================================
// 3. Fallback Constants
// ============================================================================

export const BRAND_EDITORIAL_TAGLINE = 'Made For Your Vibe';
export const BRAND_EDITORIAL_COLOR = '#881337';
export const BRAND_EDITORIAL_SUBTITLE =
  'Curated streetwear, activewear, and everyday essentials designed for modern movement.';
export const BRAND_EDITORIAL_BADGE = 'ATEEVRA EXCLUSIVE';
export const BRAND_EDITORIAL_CTA_TEXT = 'Explore Collection';
export const BRAND_EDITORIAL_CTA_LINK = '/category/women';

// ============================================================================
// 4. Seven-Step Defensive Adaptation Pipeline
// ============================================================================

/**
 * Defensively adapts and validates raw CMS hero section payloads:
 * Step 1: Input normalization (treat collections as arrays).
 * Step 2: Individual item validation (non-empty string title).
 * Step 3: Discard malformed items.
 * Step 4: Preserve native Strapi ordering (order ASC).
 * Step 5: Enforce collection clamping (max 5 slides, max 3 cards per side).
 * Step 6: Legacy root hero fallback if 0 valid slides.
 * Step 7: Deterministic brand editorial fallback if root fields also unusable.
 */
export function adaptHeroSection(
  section: CmsHeroSection,
  allowedExternalHosts: string[] = []
): AdaptedHeroSection {
  // Step 1: Input normalization
  const rawSlides = Array.isArray(section.slides) ? section.slides : [];
  const rawLeftCards = Array.isArray(section.leftCards) ? section.leftCards : [];
  const rawRightCards = Array.isArray(section.rightCards) ? section.rightCards : [];

  // Step 2 & 3: Validate individual slides and discard invalid items
  const validSlides: ValidatedHeroSlide[] = rawSlides
    .filter(
      (slide): slide is CmsHeroSlide =>
        slide !== null &&
        typeof slide === 'object' &&
        typeof slide.title === 'string' &&
        slide.title.trim().length > 0
    )
    .map((slide) => ({
      ...slide,
      title: slide.title.trim(),
      subtitle: slide.subtitle?.trim() || undefined,
      badgeText: slide.badgeText?.trim() || undefined,
      ctaText: slide.ctaText?.trim() || undefined,
      ctaLink: slide.ctaLink?.trim() || undefined,
      textAlignment: slide.textAlignment || 'left',
      validatedCta: validateCtaUrl(slide.ctaLink, allowedExternalHosts),
    }));

  // Step 2 & 3: Validate individual cards and discard invalid items
  const validLeftCards: ValidatedHeroCard[] = rawLeftCards
    .filter(
      (card): card is CmsHeroCard =>
        card !== null &&
        typeof card === 'object' &&
        typeof card.title === 'string' &&
        card.title.trim().length > 0
    )
    .map((card) => ({
      ...card,
      title: card.title.trim(),
      subtitle: card.subtitle?.trim() || undefined,
      badgeText: card.badgeText?.trim() || undefined,
      ctaText: card.ctaText?.trim() || undefined,
      ctaLink: card.ctaLink?.trim() || undefined,
      validatedCta: validateCtaUrl(card.ctaLink, allowedExternalHosts),
    }));

  const validRightCards: ValidatedHeroCard[] = rawRightCards
    .filter(
      (card): card is CmsHeroCard =>
        card !== null &&
        typeof card === 'object' &&
        typeof card.title === 'string' &&
        card.title.trim().length > 0
    )
    .map((card) => ({
      ...card,
      title: card.title.trim(),
      subtitle: card.subtitle?.trim() || undefined,
      badgeText: card.badgeText?.trim() || undefined,
      ctaText: card.ctaText?.trim() || undefined,
      ctaLink: card.ctaLink?.trim() || undefined,
      validatedCta: validateCtaUrl(card.ctaLink, allowedExternalHosts),
    }));

  // Step 4 & 5: Preserve native ordering and clamp collection bounds
  const clampedSlides = validSlides.slice(0, 5);
  const clampedLeftCards = validLeftCards.slice(0, 3);
  const clampedRightCards = validRightCards.slice(0, 3);

  // Determine layout variant
  const layoutVariant =
    section.layoutVariant === 'three_column' ? 'three_column' : 'single_banner';

  // Step 6: Legacy root hero fallback
  if (clampedSlides.length > 0) {
    return {
      layoutVariant,
      slides: clampedSlides,
      leftCards: clampedLeftCards,
      rightCards: clampedRightCards,
      mode: 'modern_slides',
      totalSlides: clampedSlides.length,
    };
  }

  // Check if legacy root fields provide valid title
  const hasValidRootTitle =
    typeof section.title === 'string' && section.title.trim().length > 0;

  if (hasValidRootTitle) {
    const legacySlide: ValidatedHeroSlide = {
      id: section.id || 'legacy-root-hero',
      title: section.title.trim(),
      subtitle: section.subtitle?.trim() || undefined,
      badgeText: section.badgeText?.trim() || undefined,
      media: section.media,
      mobileMedia: section.mobileMedia || section.media,
      ctaText: section.ctaText?.trim() || undefined,
      ctaLink: section.ctaLink?.trim() || undefined,
      textAlignment: section.textAlignment || 'center',
      validatedCta: validateCtaUrl(section.ctaLink, allowedExternalHosts),
    };

    return {
      layoutVariant,
      slides: [legacySlide],
      leftCards: clampedLeftCards,
      rightCards: clampedRightCards,
      mode: 'legacy_root',
      totalSlides: 1,
    };
  }

  // Step 7: Deterministic Brand Editorial Fallback (#881337 "Made For Your Vibe")
  const editorialSlide: ValidatedHeroSlide = {
    id: 'editorial-fallback-slide',
    title: BRAND_EDITORIAL_TAGLINE,
    subtitle: BRAND_EDITORIAL_SUBTITLE,
    badgeText: BRAND_EDITORIAL_BADGE,
    ctaText: BRAND_EDITORIAL_CTA_TEXT,
    ctaLink: BRAND_EDITORIAL_CTA_LINK,
    textAlignment: 'center',
    isEditorialFallback: true,
    validatedCta: {
      isValid: true,
      isExternal: false,
      href: BRAND_EDITORIAL_CTA_LINK,
    },
  };

  return {
    layoutVariant,
    slides: [editorialSlide],
    leftCards: clampedLeftCards,
    rightCards: clampedRightCards,
    mode: 'brand_editorial',
    totalSlides: 1,
  };
}
