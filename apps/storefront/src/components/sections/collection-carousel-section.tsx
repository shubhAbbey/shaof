import React from 'react';
import Link from 'next/link';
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

        {/* Authoritative Collection Products or Controlled Empty State */}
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
          <ProductEmptyState
            title="No Collection Products Yet"
            message="Items in this curated collection are currently unavailable. Explore other categories or check back soon."
          />
        )}
      </Container>
    </section>
  );
};

CollectionCarouselSection.displayName = 'CollectionCarouselSection';
