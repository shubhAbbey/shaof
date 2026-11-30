import React from 'react';
import type { CmsSection } from '@ecom/types';
import { HeroSection } from './hero-section';
import { BannerSection } from './banner-section';
import { SaleBannerSection } from './sale-banner-section';
import { CategoryTilesSection } from './category-tiles-section';
import { CollectionCarouselSection } from './collection-carousel-section';
import { ProductCarouselSection } from './product-carousel-section';
import { ProductGridSection } from './product-grid-section';
import { PromotionalCtaSection } from './promotional-cta-section';
import { RichTextSection } from './rich-text-section';
import { BenefitStripSection } from './benefit-strip-section';
import { SectionErrorBoundary } from './section-error-boundary';

// ============================================================================
// 1. Responsive Layout & Merchandising Engine Types
// ============================================================================

export interface ResponsiveLayoutConfig {
  desktop?: number;
  tablet?: number;
  mobile?: number;
  gap?: 'none' | 'sm' | 'md' | 'lg';
}

export interface SectionVisibilityConfig {
  hideOnMobile?: boolean;
  hideOnTablet?: boolean;
  hideOnDesktop?: boolean;
  enabled?: boolean;
  published?: boolean;
}

export interface SectionRendererProps {
  sections: CmsSection[];
  isPreview?: boolean;
  className?: string;
}

// ============================================================================
// 2. Responsive Grid & Layout Helpers
// ============================================================================

/**
 * Computes deterministic responsive CSS grid classes from CMS layout configuration.
 * Avoids arbitrary string concatenation and adheres to Tailwind CSS scan patterns.
 */
export function getResponsiveGridClasses(config: ResponsiveLayoutConfig = {}): string {
  const { desktop = 4, tablet = 3, mobile = 2, gap = 'md' } = config;

  const gapClasses: Record<string, string> = {
    none: 'gap-0',
    sm: 'gap-2 sm:gap-3',
    md: 'gap-3 sm:gap-4 md:gap-6',
    lg: 'gap-4 sm:gap-6 md:gap-8',
  };

  const mobileCols = mobile === 1 ? 'grid-cols-1' : 'grid-cols-2';

  let tabletCols = 'sm:grid-cols-3';
  if (tablet === 2) tabletCols = 'sm:grid-cols-2';
  else if (tablet === 4) tabletCols = 'sm:grid-cols-4';

  let desktopCols = 'lg:grid-cols-4';
  if (desktop === 3) desktopCols = 'lg:grid-cols-3';
  else if (desktop === 5) desktopCols = 'lg:grid-cols-5';
  else if (desktop === 6) desktopCols = 'lg:grid-cols-6';

  return `grid ${mobileCols} ${tabletCols} ${desktopCols} ${gapClasses[gap] || gapClasses.md}`;
}

/**
 * Computes responsive visibility classes based on CMS per-device display settings.
 */
export function getSectionVisibilityClass(visibility?: SectionVisibilityConfig): string {
  if (!visibility) return '';

  const { hideOnMobile, hideOnTablet, hideOnDesktop } = visibility;

  if (hideOnMobile && hideOnTablet && hideOnDesktop) {
    return 'hidden';
  }
  if (hideOnMobile && hideOnTablet) {
    return 'hidden lg:block';
  }
  if (hideOnMobile && !hideOnTablet && hideOnDesktop) {
    return 'hidden sm:block lg:hidden';
  }
  if (hideOnMobile) {
    return 'hidden sm:block';
  }
  if (hideOnDesktop && hideOnTablet) {
    return 'sm:hidden';
  }
  if (hideOnDesktop) {
    return 'lg:hidden';
  }
  if (hideOnTablet) {
    return 'sm:hidden md:block lg:hidden';
  }

  return '';
}

/**
 * Generates an authoritative cache key for Redis / BFF caching and publish invalidation.
 */
export function getCmsSectionCacheKey(
  pageSlug: string,
  section: CmsSection,
  locale: string = 'en'
): string {
  const comp = section.__component || 'unknown';
  const id = section.id || 'unidentified';
  return `cms:section:${pageSlug}:${comp}:${id}:${locale}`;
}

// ============================================================================
// 3. Defensive Runtime Section Validator
// ============================================================================

const REGISTERED_CMS_COMPONENTS = new Set<string>([
  'sections.hero',
  'sections.banner',
  'sections.sale-banner',
  'sections.category-tiles',
  'sections.collection-carousel',
  'sections.product-carousel',
  'sections.product-grid',
  'sections.promotional-cta',
  'sections.rich-text',
]);

/**
 * Defensively validates an individual CMS section payload at runtime.
 * Filters out disabled, unscheduled, malformed, or unregistered components.
 */
export function validateCmsSection(
  section: unknown,
  isPreview: boolean = false
): CmsSection | null {
  if (!section || typeof section !== 'object') {
    return null;
  }

  const candidate = section as Record<string, any>;

  // 1. Component registration validation
  if (!candidate.__component || typeof candidate.__component !== 'string') {
    return null;
  }

  if (!REGISTERED_CMS_COMPONENTS.has(candidate.__component)) {
    console.warn(
      `[SectionRenderer] Unregistered or unknown CMS section component: "${candidate.__component}"`
    );
    return null;
  }

  // 2. Publication and enabled state checks
  if (candidate.enabled === false && !isPreview) {
    return null;
  }

  if (candidate.published === false && !isPreview) {
    return null;
  }

  // 3. Scheduling validation (publishAt / expireAt)
  const now = Date.now();
  if (candidate.publishAt && typeof candidate.publishAt === 'string') {
    const publishTime = new Date(candidate.publishAt).getTime();
    if (!isNaN(publishTime) && now < publishTime && !isPreview) {
      return null;
    }
  }

  if (candidate.expireAt && typeof candidate.expireAt === 'string') {
    const expireTime = new Date(candidate.expireAt).getTime();
    if (!isNaN(expireTime) && now > expireTime && !isPreview) {
      return null;
    }
  }

  return candidate as CmsSection;
}

// ============================================================================
// 4. Central Generic Section Renderer Component
// ============================================================================

/**
 * Generic CMS-driven section renderer and responsive merchandising engine.
 * Dispatches dynamic zone sections with isolated error handling, defensive
 * payload validation, responsive visibility control, and preview awareness.
 */
export const SectionRenderer: React.FC<SectionRendererProps> = ({
  sections,
  isPreview = false,
  className = '',
}) => {
  if (!sections || !Array.isArray(sections) || sections.length === 0) {
    return null;
  }

  // Defensively validate and filter sections
  const validSections: CmsSection[] = sections
    .map((sec) => validateCmsSection(sec, isPreview))
    .filter((sec): sec is CmsSection => sec !== null);

  if (validSections.length === 0) {
    return null;
  }

  return (
    <div className={`flex flex-col w-full ${className}`.trim()} data-cms-renderer="section-engine">
      {validSections.map((section, index) => {
        const key = `${section.__component}-${section.id || index}`;
        const visibilityClass = getSectionVisibilityClass(section as any);

        let sectionContent: React.ReactNode = null;

        switch (section.__component) {
          case 'sections.hero':
            sectionContent = <HeroSection section={section} />;
            break;

          case 'sections.banner':
            sectionContent = <BannerSection section={section} />;
            break;

          case 'sections.sale-banner':
            sectionContent = <SaleBannerSection section={section} />;
            break;

          case 'sections.category-tiles':
            sectionContent = <CategoryTilesSection section={section} />;
            break;

          case 'sections.collection-carousel':
            sectionContent = <CollectionCarouselSection section={section} />;
            break;

          case 'sections.product-carousel':
            sectionContent = <ProductCarouselSection section={section} />;
            break;

          case 'sections.product-grid':
            sectionContent = <ProductGridSection section={section} />;
            break;

          case 'sections.promotional-cta':
            sectionContent = <PromotionalCtaSection section={section} />;
            break;

          case 'sections.rich-text':
            sectionContent = <RichTextSection section={section} />;
            break;

          case 'sections.benefit-strip':
            sectionContent = <BenefitStripSection section={section} />;
            break;

          default:
            sectionContent = null;
            break;
        }

        if (!sectionContent) {
          return null;
        }

        return (
          <SectionErrorBoundary key={key} componentType={section.__component} fallback={null}>
            <div
              className={visibilityClass || undefined}
              data-section-id={section.id || `idx-${index}`}
              data-section-component={section.__component}
              data-cms-preview={isPreview ? 'true' : undefined}
            >
              {sectionContent}
            </div>
          </SectionErrorBoundary>
        );
      })}
    </div>
  );
};

SectionRenderer.displayName = 'SectionRenderer';
