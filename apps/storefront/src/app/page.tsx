import React from 'react';
import type { Metadata } from 'next';
import { fetchCmsPage } from '../lib/strapi-client';
import { SectionRenderer } from '../components/sections';
import { HomepageProductFeed } from '../components/home/homepage-product-feed';
import { fetchPlpProducts } from '../lib/commerce';
import type {
  CmsPageDto,
  CmsSection,
  CmsHeroSection,
  CmsHeroSlide,
  CmsCategoryTilesSection,
  CmsProductGridSection,
} from '@ecom/types';

export const revalidate = 60; // ISR revalidation every 60 seconds

const DEFAULT_HOMEPAGE_SECTIONS: CmsSection[] = [
  {
    id: 'hero-1',
    __component: 'sections.hero',
    layoutVariant: 'three_column',
    title: 'THE FESTIVE EDIT',
    subtitle: 'Timeless Elegance, Modern Silhouettes',
    badgeText: 'Festive Season 2026',
    ctaText: 'Shop Collection',
    ctaLink: '/category/women',
    textAlignment: 'center',
    slides: [
      {
        id: 'slide-1',
        title: 'THE FESTIVE EDIT',
        subtitle: 'Timeless Elegance, Modern Silhouettes',
        badgeText: 'Festive Season 2026',
        ctaText: 'Shop Collection',
        ctaLink: '/collections/festive-edit',
        textAlignment: 'center',
        media: {
          url: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1200&q=80',
          alternativeText: 'The Festive Edit',
        },
      },
      {
        id: 'slide-2',
        title: 'NEW SEASON DROPS',
        subtitle: 'Bold Streetwear & Contemporary Silhouettes',
        badgeText: 'New Arrivals',
        ctaText: 'Explore New In',
        ctaLink: '/category/women',
        textAlignment: 'center',
        media: {
          url: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1200&q=80',
          alternativeText: 'New Season Drops',
        },
      },
      {
        id: 'slide-3',
        title: 'TIMELESS LUXURY',
        subtitle: 'Handcrafted Weaves & Pure Organic Silks',
        badgeText: 'Exclusive Capsule',
        ctaText: 'Discover Capsule',
        ctaLink: '/category/men',
        textAlignment: 'center',
        media: {
          url: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=1200&q=80',
          alternativeText: 'Timeless Luxury',
        },
      },
    ],
    leftCards: [
      {
        id: 'left-card-1',
        title: 'New Arrivals',
        subtitle: 'Fresh styles every week',
        badgeText: 'Trending',
        ctaText: 'Shop Now',
        ctaLink: '/category/women',
        media: {
          url: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=600&q=80',
          alternativeText: 'New Arrivals',
        },
      },
      {
        id: 'left-card-2',
        title: 'Best Sellers',
        subtitle: 'Most loved styles at great prices',
        badgeText: 'Popular',
        ctaText: 'Shop Now',
        ctaLink: '/category/women',
        media: {
          url: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=600&q=80',
          alternativeText: 'Best Sellers',
        },
      },
      {
        id: 'left-card-3',
        title: 'Festive Edit',
        subtitle: 'Traditional meets modern style',
        badgeText: 'Special',
        ctaText: 'Shop Now',
        ctaLink: '/category/women',
        media: {
          url: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=600&q=80',
          alternativeText: 'Festive Edit',
        },
      },
    ],
    rightCards: [
      {
        id: 'right-card-1',
        title: 'Western Tops',
        subtitle: 'Starting from ₹599',
        badgeText: 'Top Pick',
        ctaText: 'Shop Now',
        ctaLink: '/category/women',
        media: {
          url: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=600&q=80',
          alternativeText: 'Western Tops',
        },
      },
      {
        id: 'right-card-2',
        title: "Men's Collection",
        subtitle: 'Everyday essentials for every vibe',
        badgeText: 'New Season',
        ctaText: 'Shop Now',
        ctaLink: '/category/men',
        media: {
          url: 'https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?auto=format&fit=crop&w=600&q=80',
          alternativeText: "Men's Collection",
        },
      },
      {
        id: 'right-card-3',
        title: 'Curve + Plus',
        subtitle: 'Styles that celebrate you',
        badgeText: 'Exclusive',
        ctaText: 'Shop Now',
        ctaLink: '/category/curve-plus',
        media: {
          url: 'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?auto=format&fit=crop&w=600&q=80',
          alternativeText: 'Curve + Plus',
        },
      },
    ],
  },
  {
    id: 'category-tiles-1',
    __component: 'sections.category-tiles',
    title: 'Shop by Category',
    subtitle: 'Handpicked styles curated for every occasion',
    layout: 'circular_rail',
    desktopVisibleItems: 6,
    mobileVisibleItems: 3,
    sliderEnabled: false,
  },
  {
    id: 'benefit-strip-1',
    __component: 'sections.benefit-strip',
    title: 'Store Guarantees',
    items: [], // Kept hidden until verified policy claims are configured in CMS
    hideOnMobile: false,
  },
  {
    id: 'sale-banner-1',
    __component: 'sections.sale-banner',
    title: 'Mega Season Finale Sale',
    discountHighlight: 'UP TO 60% OFF + EXTRA 10% ON PREPAID',
    badgeText: 'LIMITED TIME FLASH DEAL',
    ctaText: 'Explore Flash Sale',
    ctaLink: '/sale',
    timerEndDate: '2026-11-24T23:59:59.000Z',
    disclaimerText: 'Limited time flash offer | Free shipping on orders above ₹999',
  },
  {
    id: 'product-grid-1',
    __component: 'sections.product-grid',
    title: 'Trending New Arrivals',
    subtitle: 'Fresh drops added weekly to elevate your wardrobe',
    limit: 12,
    desktopVisibleItems: 4,
    mobileVisibleItems: 2,
    sliderEnabled: true,
    viewAllLink: '/category/women',
    filterTabs: ['All', 'Ethnic Wear', 'Western Tops', 'Dresses', 'Men Shirts'],
  },
  {
    id: 'promotional-cta-1',
    __component: 'sections.promotional-cta',
    title: 'The Linen & Silk Capsule',
    description: 'Experience breathable luxury with our limited-edition pure mulberry silks and handwoven organic linens.',
    badgeText: 'LIMITED EDITION',
    ctaText: 'Discover the Capsule',
    ctaLink: '/collections/capsule',
  },
];

export async function generateMetadata(): Promise<Metadata> {
  const page = await fetchCmsPage('homepage');

  if (page?.seo) {
    return {
      title: page.seo.metaTitle || 'Ateevra | Made For Your Vibe',
      description:
        page.seo.metaDescription ||
        'Discover high quality fashion, ethnic kurtas, sarees, and modern western silhouettes with fast delivery across India.',
      alternates: {
        canonical: page.seo.canonicalUrl || 'https://ateevra.in',
      },
      robots: page.seo.preventIndexing ? { index: false, follow: false } : undefined,
    };
  }

  return {
    title: 'Ateevra | Made For Your Vibe',
    description:
      'Discover high quality fashion, ethnic kurtas, sarees, and modern western silhouettes with fast delivery across India.',
  };
}

/**
 * Adaptively enhances CMS sections to preserve CMS-authored content while
 * guaranteeing the approved P04 design presentations (Three-Column Campaign Hero,
 * Circular Category Rail) when legacy or unpopulated Strapi records are returned.
 *
 * Deterministic Precedence Rules:
 * 1. Missing/Empty Payload: If cmsSections is null/empty, returns DEFAULT_HOMEPAGE_SECTIONS.
 * 2. Explicit Modern Choices: If hero.layoutVariant === 'single_banner', respect it.
 * 3. Legacy Payload Upgrades:
 *    - hero.layoutVariant == null defaults to 'three_column' (P04 approved desktop presentation).
 *    - hero.slides == null / [] creates a slide from CMS root title/subtitle/media, or falls back to default slide.
 *    - hero.leftCards / rightCards == null / [] enhances with the 3 approved fallback campaign cards.
 *    - category-tiles with legacy layout: 'grid' upgrades to layout: 'circular_rail' with mobileVisibleItems: 3.
 *    - benefit-strip: if missing from CMS, injects dormant placeholder (items: []) so unapproved claims remain hidden.
 *    - sale-banner: preserves CMS timerEndDate as-is (fail-closed if null/expired).
 *    - product-grid: provides approved category filterTabs for client-side filtering without mock products.
 */
function mergeAdaptiveHomepageSections(cmsSections?: CmsSection[] | null): CmsSection[] {
  if (!cmsSections || cmsSections.length === 0) {
    return DEFAULT_HOMEPAGE_SECTIONS;
  }

  const defaultHero = DEFAULT_HOMEPAGE_SECTIONS.find(
    (s) => s.__component === 'sections.hero'
  ) as CmsHeroSection | undefined;
  const defaultBenefitStrip = DEFAULT_HOMEPAGE_SECTIONS.find(
    (s) => s.__component === 'sections.benefit-strip'
  );

  const enhancedSections: CmsSection[] = [];
  let benefitStripFound = false;

  for (const rawSec of cmsSections) {
    // 1. Hero Section Adaptive Enhancement
    if (rawSec.__component === 'sections.hero') {
      const hero = rawSec as CmsHeroSection;

      // Layout Variant: Explicit 'single_banner' respected; null/undefined upgraded to 'three_column'
      const layoutVariant =
        hero.layoutVariant === 'single_banner' ? 'single_banner' : 'three_column';

      // Slides: Preserve valid CMS slides; ensure center section operates as a multi-slide campaign slider
      let slides: CmsHeroSlide[] = [];
      if (Array.isArray(hero.slides) && hero.slides.length > 1) {
        slides = hero.slides;
      } else if (Array.isArray(hero.slides) && hero.slides.length === 1) {
        slides = [hero.slides[0], ...(defaultHero?.slides?.slice(1) || [])];
      } else if (typeof hero.title === 'string' && hero.title.trim().length > 0) {
        const rootSlide = {
          id: hero.id ? `slide-${hero.id}` : 'slide-1',
          title: hero.title.trim(),
          subtitle: hero.subtitle?.trim() || defaultHero?.slides?.[0]?.subtitle,
          badgeText: hero.badgeText?.trim() || defaultHero?.slides?.[0]?.badgeText,
          ctaText: hero.ctaText?.trim() || defaultHero?.slides?.[0]?.ctaText,
          ctaLink: hero.ctaLink?.trim() || defaultHero?.slides?.[0]?.ctaLink || '/collections/festive-edit',
          textAlignment: hero.textAlignment || 'center',
          media: hero.media || defaultHero?.slides?.[0]?.media,
          mobileMedia: hero.mobileMedia || hero.media || defaultHero?.slides?.[0]?.media,
        };
        const additionalSlides = defaultHero?.slides?.slice(1) || [];
        slides = [rootSlide, ...additionalSlides];
      } else if (defaultHero?.slides && defaultHero.slides.length > 0) {
        slides = defaultHero.slides;
      }

      // Left Cards: Preserve CMS cards; ensure each card layer has an image
      let leftCards =
        Array.isArray(hero.leftCards) && hero.leftCards.length > 0
          ? hero.leftCards.slice(0, 3)
          : defaultHero?.leftCards || [];
      leftCards = leftCards.map((card, idx) => ({
        ...card,
        media: card.media || defaultHero?.leftCards?.[idx]?.media,
      }));

      // Right Cards: Preserve CMS cards; ensure each card layer has an image
      let rightCards =
        Array.isArray(hero.rightCards) && hero.rightCards.length > 0
          ? hero.rightCards.slice(0, 3)
          : defaultHero?.rightCards || [];
      rightCards = rightCards.map((card, idx) => ({
        ...card,
        media: card.media || defaultHero?.rightCards?.[idx]?.media,
      }));

      enhancedSections.push({
        ...hero,
        layoutVariant,
        slides,
        leftCards,
        rightCards,
      });
      continue;
    }

    // 2. Category Tiles Adaptive Enhancement
    if (rawSec.__component === 'sections.category-tiles') {
      const catSec = rawSec as CmsCategoryTilesSection;

      // Preserve CMS items, title, subtitle. Upgrade layout to approved circular_rail.
      enhancedSections.push({
        ...catSec,
        layout: 'circular_rail',
        mobileVisibleItems: catSec.mobileVisibleItems || 3,
        sliderEnabled: true,
      });
      continue;
    }

    // 3. Benefit Strip Tracking
    if (rawSec.__component === 'sections.benefit-strip') {
      benefitStripFound = true;
      enhancedSections.push(rawSec);
      continue;
    }

    // 4. Product Grid Adaptive Enhancement (filterTabs support)
    if (rawSec.__component === 'sections.product-grid') {
      const prodGrid = rawSec as CmsProductGridSection;
      enhancedSections.push({
        ...prodGrid,
        filterTabs:
          prodGrid.filterTabs && prodGrid.filterTabs.length > 0
            ? prodGrid.filterTabs
            : ['All', 'Ethnic Wear', 'Western Tops', 'Dresses', 'Men Shirts'],
      });
      continue;
    }

    // All other CMS sections (sale-banner, collection-carousel, promotional-cta) preserved as-is
    enhancedSections.push(rawSec);
  }

  // If benefit strip was not in CMS, insert dormant placeholder (items: []) after category tiles
  if (!benefitStripFound && defaultBenefitStrip) {
    const catIdx = enhancedSections.findIndex(
      (s) => s.__component === 'sections.category-tiles'
    );
    if (catIdx !== -1) {
      enhancedSections.splice(catIdx + 1, 0, defaultBenefitStrip);
    } else {
      enhancedSections.push(defaultBenefitStrip);
    }
  }

  return enhancedSections;
}

export default async function HomePage() {
  const page: CmsPageDto | null = await fetchCmsPage('homepage');
  const sections = mergeAdaptiveHomepageSections(page?.sections);

  // Fetch initial batch of products from Medusa for the bottom infinite feed
  const feedResult = await fetchPlpProducts({
    limit: 24,
    offset: 0,
    sort: 'relevance',
  });

  return (
    <main className="min-h-screen bg-white">
      {/* CMS-driven editorial homepage sections */}
      <SectionRenderer sections={sections} />

      {/* Dedicated bottom homepage multi-row infinite product feed */}
      <HomepageProductFeed
        initialProducts={feedResult.products}
        initialTotalCount={feedResult.totalCount}
        initialHasMore={feedResult.hasMore}
        initialNextOffset={feedResult.nextOffset}
      />
    </main>
  );
}
