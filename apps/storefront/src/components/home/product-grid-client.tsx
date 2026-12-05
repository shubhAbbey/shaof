'use client';

import React, { useState, useMemo } from 'react';
import type { CmsProductGridSection } from '@ecom/types';
import type { StorefrontProduct } from '../../lib/commerce';
import { ProductCard } from '../sections/product-card';
import { CategoryFilterTabs } from './category-filter-tabs';
import { HorizontalItemScroller } from '../ui/horizontal-item-scroller';
import { ProductEmptyState } from '../sections/section-skeletons';

export interface ProductGridClientProps {
  section: CmsProductGridSection;
  initialProducts: StorefrontProduct[];
}

function getItemWidthClass(desktopCount: number = 6): string {
  if (desktopCount === 4) {
    return 'w-[140px] sm:w-[170px] lg:w-[calc(25%-12px)] shrink-0 snap-start';
  }
  if (desktopCount === 5) {
    return 'w-[140px] sm:w-[170px] md:w-[200px] lg:w-[calc(20%-13px)] shrink-0 snap-start';
  }
  return 'w-[135px] sm:w-[160px] md:w-[185px] lg:w-[calc(16.666%-12px)] shrink-0 snap-start';
}

export const ProductGridClient: React.FC<ProductGridClientProps> = ({ section, initialProducts }) => {
  const [activeCategory, setActiveCategory] = useState<string>('All');

  // Derive unique categories from loaded products + configured filterTabs
  const categories = useMemo(() => {
    const set = new Set<string>();
    set.add('All');
    if (section.filterTabs && Array.isArray(section.filterTabs)) {
      section.filterTabs.forEach((tab: string) => set.add(tab));
    }
    initialProducts.forEach((p) => {
      if (p.categoryName) {
        set.add(p.categoryName);
      }
    });
    return Array.from(set);
  }, [section.filterTabs, initialProducts]);

  // Client-side filtering on already-loaded products
  const filteredProducts = useMemo(() => {
    if (activeCategory === 'All') {
      return initialProducts;
    }
    return initialProducts.filter(
      (p) =>
        p.categoryName?.toLowerCase() === activeCategory.toLowerCase() ||
        p.categoryHandle?.toLowerCase() === activeCategory.toLowerCase()
    );
  }, [activeCategory, initialProducts]);

  const desktopVisibleItems = section.desktopVisibleItems || section.columns || 6;
  const mobileVisibleItems = section.mobileVisibleItems || 2;
  const sliderEnabled = section.sliderEnabled !== false;
  const itemWidthClass = getItemWidthClass(desktopVisibleItems);

  const hasLiveProducts = initialProducts && initialProducts.length > 0;

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Category Filter Pills */}
      {hasLiveProducts && categories.length > 1 && (
        <CategoryFilterTabs
          categories={categories}
          activeCategory={activeCategory}
          onSelectCategory={setActiveCategory}
        />
      )}

      {/* Render authoritative live products or controlled empty state (zero static/mock items) */}
      {hasLiveProducts ? (
        filteredProducts.length === 0 ? (
          <ProductEmptyState
            title={`No products in "${activeCategory}"`}
            message="Try selecting another category or view all products."
          />
        ) : sliderEnabled ? (
          <HorizontalItemScroller
            desktopVisibleItems={desktopVisibleItems}
            mobileVisibleItems={mobileVisibleItems}
            sliderEnabled={sliderEnabled}
          >
            {filteredProducts.map((product) => (
              <div key={product.id} className={itemWidthClass}>
                <ProductCard product={product} />
              </div>
            ))}
          </HorizontalItemScroller>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-3.5">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )
      ) : (
        <ProductEmptyState
          title="No Products Available"
          message="Fresh arrivals are currently being published. Please check back shortly or explore another category."
        />
      )}
    </div>
  );
};

ProductGridClient.displayName = 'ProductGridClient';
