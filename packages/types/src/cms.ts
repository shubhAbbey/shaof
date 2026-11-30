// ==========================================
// 1. CMS Page & Content Types
// ==========================================

export type CmsPageType =
  | 'homepage'
  | 'landing_page'
  | 'sale_page'
  | 'campaign_page'
  | 'brand_content_page'
  | 'policy_page';

export interface CmsMediaDto {
  id?: number | string;
  url: string;
  alternativeText?: string;
  width?: number;
  height?: number;
  mime?: string;
  formats?: Record<string, { url: string; width: number; height: number }>;
}

export interface CmsSeoDto {
  id?: number | string;
  metaTitle: string;
  metaDescription: string;
  shareImage?: CmsMediaDto;
  canonicalUrl?: string;
  keywords?: string;
  preventIndexing?: boolean;
}

// ==========================================
// 2. CMS Dynamic Zone Reusable Sections
// ==========================================

export type CmsSectionComponentType =
  | 'sections.hero'
  | 'sections.banner'
  | 'sections.sale-banner'
  | 'sections.rich-text'
  | 'sections.category-tiles'
  | 'sections.collection-carousel'
  | 'sections.product-carousel'
  | 'sections.product-grid'
  | 'sections.promotional-cta'
  | 'sections.benefit-strip';

export interface CmsBaseSection {
  id: number | string;
  __component: CmsSectionComponentType;
  showTitle?: boolean;
  showSubtitle?: boolean;
  hideTitle?: boolean;
  hideSubtitle?: boolean;
}

export interface CmsHeroSlide {
  id?: number | string;
  title: string;
  subtitle?: string;
  badgeText?: string;
  ctaText?: string;
  ctaLink?: string;
  media?: CmsMediaDto;
  mobileMedia?: CmsMediaDto;
  textAlignment?: 'left' | 'center' | 'right';
}

export interface CmsHeroCard {
  id?: number | string;
  title: string;
  subtitle?: string;
  badgeText?: string;
  ctaText?: string;
  ctaLink?: string;
  media?: CmsMediaDto;
}

export interface CmsHeroSection extends CmsBaseSection {
  __component: 'sections.hero';
  title: string;
  subtitle?: string;
  badgeText?: string;
  media?: CmsMediaDto;
  mobileMedia?: CmsMediaDto;
  ctaText?: string;
  ctaLink?: string;
  textAlignment?: 'left' | 'center' | 'right';
  layoutVariant?: 'single_banner' | 'three_column';
  slides?: CmsHeroSlide[];
  leftCards?: CmsHeroCard[];
  rightCards?: CmsHeroCard[];
}

export interface CmsBannerSection extends CmsBaseSection {
  __component: 'sections.banner';
  title: string;
  subtitle?: string;
  badgeText?: string;
  media?: CmsMediaDto;
  mobileMedia?: CmsMediaDto;
  ctaLink?: string;
  ctaLabel?: string;
}

export interface CmsSaleBannerSection extends CmsBaseSection {
  __component: 'sections.sale-banner';
  title: string;
  discountHighlight?: string;
  badgeText?: string;
  disclaimerText?: string;
  timerEndDate?: string;
  ctaText?: string;
  ctaLink?: string;
  backgroundColor?: string;
}

export interface CmsRichTextSection extends CmsBaseSection {
  __component: 'sections.rich-text';
  content: string;
}

export interface CmsCategoryItemDto {
  id?: number | string;
  title: string;
  categoryHandle: string;
  image?: CmsMediaDto;
  link?: string;
}

export interface CmsCategoryTilesSection extends CmsBaseSection {
  __component: 'sections.category-tiles';
  title?: string;
  subtitle?: string;
  layout?: 'grid' | 'carousel' | 'tiles' | 'circular_rail';
  items?: CmsCategoryItemDto[];
  desktopVisibleItems?: number;
  mobileVisibleItems?: number;
  sliderEnabled?: boolean;
}

export interface CmsValuePropItem {
  id?: number | string;
  title: string;
  subtitle: string;
  icon?: string;
  policyLink?: string;
}

export interface CmsBenefitStripSection extends CmsBaseSection {
  __component: 'sections.benefit-strip';
  title?: string;
  subtitle?: string;
  items?: CmsValuePropItem[];
  hideOnMobile?: boolean;
  backgroundColor?: string;
}

export interface CmsCollectionCarouselSection extends CmsBaseSection {
  __component: 'sections.collection-carousel';
  title: string;
  subtitle?: string;
  collectionHandle: string;
  viewAllLink?: string;
  limit?: number;
  desktopVisibleItems?: number;
  mobileVisibleItems?: number;
  sliderEnabled?: boolean;
}

export interface CmsProductCarouselSection extends CmsBaseSection {
  __component: 'sections.product-carousel';
  title: string;
  subtitle?: string;
  collectionHandle?: string;
  categoryHandle?: string;
  productHandles?: string[];
  viewAllLink?: string;
  limit?: number;
  desktopVisibleItems?: number;
  mobileVisibleItems?: number;
  sliderEnabled?: boolean;
}

export interface CmsProductGridSection extends CmsBaseSection {
  __component: 'sections.product-grid';
  title: string;
  subtitle?: string;
  collectionHandle?: string;
  categoryHandle?: string;
  productHandles?: string[];
  filterTabs?: string[];
  columns?: number;
  limit?: number;
  desktopVisibleItems?: number;
  mobileVisibleItems?: number;
  sliderEnabled?: boolean;
  viewAllLink?: string;
}

export interface CmsPromotionalCtaSection extends CmsBaseSection {
  __component: 'sections.promotional-cta';
  title: string;
  description?: string;
  badgeText?: string;
  ctaText: string;
  ctaLink: string;
  image?: CmsMediaDto;
  layout?: 'split' | 'centered' | 'card';
}

export type CmsSection =
  | CmsHeroSection
  | CmsBannerSection
  | CmsSaleBannerSection
  | CmsRichTextSection
  | CmsCategoryTilesSection
  | CmsCollectionCarouselSection
  | CmsProductCarouselSection
  | CmsProductGridSection
  | CmsPromotionalCtaSection
  | CmsBenefitStripSection;

// ==========================================
// 3. CMS Page DTO
// ==========================================

export interface CmsPageDto {
  id: number | string;
  documentId?: string;
  title: string;
  slug: string;
  pageType: CmsPageType;
  description?: string;
  seo?: CmsSeoDto;
  sections: CmsSection[];
  createdAt?: string;
  updatedAt?: string;
  publishedAt?: string;
}

// ==========================================
// 4. Navigation Models
// ==========================================

export interface CmsNavSubItemDto {
  label: string;
  href: string;
  isHot?: boolean;
  isNew?: boolean;
}

export interface CmsNavGroupDto {
  title: string;
  items: CmsNavSubItemDto[];
}

export interface CmsNavFeaturedDto {
  title: string;
  subtitle?: string;
  href: string;
  badge?: string;
  image?: string;
}

export interface CmsCategoryNavItemDto {
  id: string;
  name: string;
  handle: string;
  href: string;
  badge?: string;
  groups: CmsNavGroupDto[];
  featured?: CmsNavFeaturedDto[];
}

export interface CmsFooterNavColumnDto {
  title: string;
  items: {
    label: string;
    href: string;
    isExternal?: boolean;
  }[];
}

export interface CmsNavigationItemDto {
  label: string;
  url?: string;
  href?: string;
  categoryHandle?: string;
  collectionHandle?: string;
  badge?: string;
  children?: CmsNavigationItemDto[];
  [key: string]: any;
}

export interface CmsNavigationDto {
  id?: number | string;
  documentId?: string;
  title: string;
  handle: string;
  items: any; // Flexible JSON tree for header-nav (CmsCategoryNavItemDto[]) or footer-nav (CmsFooterNavColumnDto[])
}

// ==========================================
// 5. Global Settings Models
// ==========================================

export interface CmsValuePropositionDto {
  id?: number | string;
  title: string;
  subtitle: string;
  icon?: string;
}

export interface CmsGlobalSettingsDto {
  id?: number | string;
  documentId?: string;
  siteName: string;
  siteTagline?: string;
  logo?: CmsMediaDto;
  logoIcon?: string;
  announcementText?: string;
  announcementLink?: string;
  freeShippingThreshold?: number;
  footerAboutText?: string;
  trendingSearches?: string[];
  defaultSeo?: CmsSeoDto;
  valuePropositions?: CmsValuePropositionDto[];
}


