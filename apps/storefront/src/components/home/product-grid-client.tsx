'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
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

export interface CuratedStyleCard {
  id: string;
  title: string;
  category: string;
  imageUrl: string;
  href: string;
}

const DEFAULT_NEW_ARRIVALS_STYLES: CuratedStyleCard[] = [
  {
    id: 'na-1',
    title: 'Embroidered Silk Kurta',
    category: 'Ethnic Wear',
    imageUrl: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=600&q=80',
    href: '/category/women',
  },
  {
    id: 'na-2',
    title: 'Zari Woven Silk Saree',
    category: 'Ethnic Wear',
    imageUrl: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=600&q=80',
    href: '/category/women',
  },
  {
    id: 'na-3',
    title: 'Pleated Satin Blouse',
    category: 'Western Tops',
    imageUrl: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=600&q=80',
    href: '/category/women',
  },
  {
    id: 'na-4',
    title: 'Tiered Floral Midi',
    category: 'Dresses',
    imageUrl: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=600&q=80',
    href: '/category/women',
  },
  {
    id: 'na-5',
    title: 'Classic Oxford Cotton',
    category: 'Men Shirts',
    imageUrl: 'https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?auto=format&fit=crop&w=600&q=80',
    href: '/category/men',
  },
  {
    id: 'na-6',
    title: 'Wrap Velvet Silhouette',
    category: 'Dresses',
    imageUrl: 'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?auto=format&fit=crop&w=600&q=80',
    href: '/category/curve-plus',
  },
  {
    id: 'na-7',
    title: 'Handblocked Kurti Set',
    category: 'Ethnic Wear',
    imageUrl: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=600&q=80',
    href: '/category/women',
  },
  {
    id: 'na-8',
    title: 'Cropped Linen Shirt',
    category: 'Western Tops',
    imageUrl: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=600&q=80',
    href: '/category/women',
  },
  {
    id: 'na-9',
    title: 'Relaxed Cuban Collar',
    category: 'Men Shirts',
    imageUrl: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=600&q=80',
    href: '/category/men',
  },
];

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

  // Filter curated smaller style cards
  const filteredStyles = useMemo(() => {
    if (activeCategory === 'All') {
      return DEFAULT_NEW_ARRIVALS_STYLES;
    }
    return DEFAULT_NEW_ARRIVALS_STYLES.filter(
      (s) => s.category.toLowerCase() === activeCategory.toLowerCase()
    );
  }, [activeCategory]);

  const desktopVisibleItems = section.desktopVisibleItems || section.columns || 6;
  const mobileVisibleItems = section.mobileVisibleItems || 2;
  const sliderEnabled = section.sliderEnabled !== false;
  const itemWidthClass = getItemWidthClass(desktopVisibleItems);

  const hasLiveProducts = initialProducts && initialProducts.length > 0;

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Category Filter Pills */}
      {categories.length > 1 && (
        <CategoryFilterTabs
          categories={categories}
          activeCategory={activeCategory}
          onSelectCategory={setActiveCategory}
        />
      )}

      {/* When live products exist from Medusa */}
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
        /* Smaller Style Cards in both Desktop & Mobile (Never empty) */
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-3.5">
          {filteredStyles.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              className="group relative flex flex-col justify-end overflow-hidden rounded-xl border border-gray-200/90 bg-gray-950 aspect-[3/4] shadow-xs hover:shadow-md transition-all duration-300 block"
            >
              <Image
                src={item.imageUrl}
                alt={item.title}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw"
                className="object-cover object-center transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent pointer-events-none" />
              <div className="relative z-10 p-2 sm:p-2.5 w-full pointer-events-none">
                <span className="text-[10px] sm:text-[11px] font-bold text-rose-200 uppercase tracking-wider line-clamp-1">
                  {item.category}
                </span>
                <h3 className="text-xs sm:text-sm font-bold text-white tracking-tight leading-snug line-clamp-1 group-hover:text-rose-100 transition-colors">
                  {item.title}
                </h3>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

ProductGridClient.displayName = 'ProductGridClient';

ProductGridClient.displayName = 'ProductGridClient';
