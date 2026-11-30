import React from 'react';
import Link from 'next/link';
import type { CmsProductGridSection } from '@ecom/types';
import { Container } from '../ui/container';
import { Heading, Text } from '../ui/typography';
import { fetchCommerceProducts } from '../../lib/commerce';
import type { StorefrontProduct } from '../../lib/commerce';
import { Sparkles, ArrowRight } from 'lucide-react';
import { ProductGridClient } from '../home/product-grid-client';

export interface ProductGridSectionProps {
  section: CmsProductGridSection;
}

export const ProductGridSection = async ({ section }: ProductGridSectionProps) => {
  let products: StorefrontProduct[] = [];

  try {
    products = await fetchCommerceProducts({
      collectionHandle: section.collectionHandle,
      categoryHandle: section.categoryHandle,
      limit: section.limit || 12,
    });
  } catch (err) {
    console.error('Failed to fetch grid products:', err);
    products = [];
  }

  // Decision 4 & Requirement 4: Zero fabricated mock products. If 0 products returned from API, do not invent mock records.
  const viewAllHref =
    section.viewAllLink ||
    (section.categoryHandle
      ? `/category/${section.categoryHandle}`
      : section.collectionHandle
      ? `/collections/${section.collectionHandle}`
      : '/category/women');

  const shouldShowTitle = section.showTitle !== false && !section.hideTitle;
  const shouldShowSubtitle = section.showSubtitle === true && !section.hideSubtitle;
  const hasHeader = (shouldShowTitle && Boolean(section.title)) || (shouldShowSubtitle && Boolean(section.subtitle));

  return (
    <section className="w-full py-6 sm:py-8 lg:py-10 bg-white">
      <Container size="xl">
        {hasHeader && (
          <div className="flex items-center justify-between mb-4 sm:mb-6">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-900 mb-1">
                <Sparkles className="h-3.5 w-3.5" />
                <span>NEW ARRIVALS</span>
              </div>
              {shouldShowTitle && (
                <Heading level={2} size="lg" className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
                  {section.title}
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

        {/* Client-side product grid with interactive category tab filtering */}
        <ProductGridClient section={section} initialProducts={products} />
      </Container>
    </section>
  );
};

ProductGridSection.displayName = 'ProductGridSection';
