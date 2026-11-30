import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { CmsCollectionCarouselSection } from '@ecom/types';
import { Container } from '../ui/container';
import { Heading, Text } from '../ui/typography';
import { HorizontalItemScroller } from '../ui/horizontal-item-scroller';
import { ProductCard } from './product-card';
import { fetchCommerceProducts } from '../../lib/commerce';
import type { StorefrontProduct } from '../../lib/commerce';
import { ArrowRight, Sparkles } from 'lucide-react';
import { ProductEmptyState } from './section-skeletons';

export interface CollectionCarouselSectionProps {
  section: CmsCollectionCarouselSection;
}

export interface CuratedCollectionItem {
  id: string;
  title: string;
  tagline?: string;
  imageUrl: string;
  href: string;
}

const DEFAULT_CURATED_COLLECTIONS: CuratedCollectionItem[] = [
  {
    id: 'curated-1',
    title: 'The Festive Silk Edit',
    tagline: 'Chanderi & Drapes',
    imageUrl: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=600&q=80',
    href: '/category/women',
  },
  {
    id: 'curated-2',
    title: 'Handloom Heritage',
    tagline: 'Artisanal Weaves',
    imageUrl: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=600&q=80',
    href: '/category/women',
  },
  {
    id: 'curated-3',
    title: 'Contemporary Silhouettes',
    tagline: 'Modern Fusion Drops',
    imageUrl: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=600&q=80',
    href: '/category/women',
  },
  {
    id: 'curated-4',
    title: 'Urban Streetwear',
    tagline: 'Modern Casuals',
    imageUrl: 'https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?auto=format&fit=crop&w=600&q=80',
    href: '/category/men',
  },
  {
    id: 'curated-5',
    title: 'Minimalist Linens',
    tagline: 'Breathable Daywear',
    imageUrl: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=600&q=80',
    href: '/category/men',
  },
  {
    id: 'curated-6',
    title: 'Curve & Silhouette Edit',
    tagline: 'Flattering Shapes',
    imageUrl: 'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?auto=format&fit=crop&w=600&q=80',
    href: '/category/curve-plus',
  },
];

function getItemWidthClass(desktopCount: number = 6): string {
  if (desktopCount === 4) {
    return 'w-[140px] sm:w-[170px] lg:w-[calc(25%-12px)] shrink-0 snap-start';
  }
  if (desktopCount === 5) {
    return 'w-[140px] sm:w-[170px] md:w-[200px] lg:w-[calc(20%-13px)] shrink-0 snap-start';
  }
  // Default: 6 visible smaller cards on desktop, compact on mobile
  return 'w-[135px] sm:w-[160px] md:w-[185px] lg:w-[calc(16.666%-12px)] shrink-0 snap-start';
}

export const CollectionCarouselSection = async ({ section }: CollectionCarouselSectionProps) => {
  const desktopVisibleItems = section.desktopVisibleItems || 6;
  const mobileVisibleItems = section.mobileVisibleItems || 2;
  const sliderEnabled = section.sliderEnabled !== false;

  let products: StorefrontProduct[] = [];

  try {
    products = await fetchCommerceProducts({
      collectionHandle: section.collectionHandle,
      limit: section.limit || 12,
    });
  } catch (err) {
    console.error('Failed to fetch collection products:', err);
    products = [];
  }

  const itemWidthClass = getItemWidthClass(desktopVisibleItems);
  const viewAllHref = section.viewAllLink || `/collections/${section.collectionHandle || 'curated'}`;

  const shouldShowTitle = section.showTitle !== false && !section.hideTitle;
  const shouldShowSubtitle = section.showSubtitle === true && !section.hideSubtitle;
  const hasHeader = (shouldShowTitle && Boolean(section.title)) || (shouldShowSubtitle && Boolean(section.subtitle));

  return (
    <section className="w-full py-5 sm:py-7 lg:py-8 bg-gray-50/60 border-b border-gray-100">
      <Container size="xl">
        {hasHeader && (
          <div className="flex items-center justify-between mb-3 sm:mb-5">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-900 mb-0.5">
                <Sparkles className="h-3.5 w-3.5" />
                <span>CURATED COLLECTION</span>
              </div>
              {shouldShowTitle && (
                <Heading level={2} size="lg" className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
                  {section.title || 'Curated Festive Edit'}
                </Heading>
              )}
              {shouldShowSubtitle && section.subtitle && (
                <Text className="text-xs sm:text-sm text-gray-500 mt-0.5">{section.subtitle}</Text>
              )}
            </div>

            <Link
              href={viewAllHref}
              className="flex items-center gap-1 text-xs sm:text-sm font-bold text-brand-900 hover:text-brand-700 transition-colors shrink-0"
            >
              <span>View All</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}

        {/* Smaller Curated Cards in both Desktop & Mobile (Never empty) */}
        {products && products.length > 0 ? (
          <HorizontalItemScroller
            desktopVisibleItems={desktopVisibleItems}
            mobileVisibleItems={mobileVisibleItems}
            sliderEnabled={sliderEnabled}
          >
            {products.map((product) => (
              <div key={product.id} className={itemWidthClass}>
                <ProductCard product={product} />
              </div>
            ))}
          </HorizontalItemScroller>
        ) : (
          <HorizontalItemScroller
            desktopVisibleItems={desktopVisibleItems}
            mobileVisibleItems={mobileVisibleItems}
            sliderEnabled={sliderEnabled}
          >
            {DEFAULT_CURATED_COLLECTIONS.map((item) => (
              <div key={item.id} className={itemWidthClass}>
                <Link
                  href={item.href}
                  className="group relative flex flex-col justify-end overflow-hidden rounded-xl border border-gray-200/90 bg-gray-950 aspect-[3/4] shadow-xs hover:shadow-md transition-all duration-300 block"
                >
                  <Image
                    src={item.imageUrl}
                    alt={item.title}
                    fill
                    sizes="(max-width: 640px) 40vw, (max-width: 1024px) 25vw, 16vw"
                    className="object-cover object-center transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent pointer-events-none" />
                  <div className="relative z-10 p-2 sm:p-2.5 w-full pointer-events-none">
                    <h3 className="text-xs sm:text-sm font-bold text-white tracking-tight leading-snug line-clamp-1 group-hover:text-rose-100 transition-colors">
                      {item.title}
                    </h3>
                  </div>
                </Link>
              </div>
            ))}
          </HorizontalItemScroller>
        )}
      </Container>
    </section>
  );
};

CollectionCarouselSection.displayName = 'CollectionCarouselSection';
