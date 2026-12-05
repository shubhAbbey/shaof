'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowRight, ChevronRight, LayoutGrid, X } from 'lucide-react';
import type { CmsCategoryNavItemDto } from '@ecom/types';
import { ALL_CATEGORY, normalizeCategories } from '../../data/navigation';
import { useUi } from '../../providers/ui-provider';
import { useStorefrontCms } from '../../context/storefront-cms-context';
import { cn } from '../../lib/utils';
import { SearchBar } from './search-bar';
import {
  MegaMenuFeaturedCards,
  MegaMenuGroupsList,
  MegaMenuTrendingSection,
} from './mega-menu';

export interface MobileCategorySheetProps {
  navigation?: CmsCategoryNavItemDto[];
}

/**
 * Msite-only 2-column Categories overlay opened from the bottom nav bar.
 * Left column lists top-level categories; right column mirrors desktop MegaMenu
 * sections divided by crisp horizontal lines.
 */
export const MobileCategorySheet: React.FC<MobileCategorySheetProps> = ({ navigation }) => {
  const { isMobileCategoriesOpen, closeMobileCategories } = useUi();
  const { globalSettings } = useStorefrontCms();
  const pathname = usePathname();
  const router = useRouter();
  const rightPaneRef = useRef<HTMLDivElement | null>(null);

  const popularCategories = useMemo(
    () =>
      Array.isArray(navigation) && navigation.length > 0
        ? normalizeCategories(navigation)
            .slice(0, 6)
            .map((c) => ({ name: c.name, href: c.href }))
        : undefined,
    [navigation]
  );

  const railCategories = useMemo(() => {
    const merged = [ALL_CATEGORY, ...normalizeCategories(navigation)];
    return merged.filter(
      (c) => (c.groups && c.groups.length > 0) || (c.featured && c.featured.length > 0)
    );
  }, [navigation]);

  const [selectedHandle, setSelectedHandle] = useState<string>(
    railCategories[0]?.handle || 'all'
  );

  // Close sheet automatically on route navigation or Escape key
  useEffect(() => {
    closeMobileCategories();
  }, [pathname, closeMobileCategories]);

  useEffect(() => {
    if (!isMobileCategoriesOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeMobileCategories();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileCategoriesOpen, closeMobileCategories]);

  // Prevent background page scroll while sheet is open on msite
  useEffect(() => {
    if (!isMobileCategoriesOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isMobileCategoriesOpen]);

  if (!isMobileCategoriesOpen || railCategories.length === 0) return null;

  const activeCategory =
    railCategories.find((c) => c.handle === selectedHandle) || railCategories[0];

  const handleSelectCategory = (handle: string) => {
    setSelectedHandle(handle);
    rightPaneRef.current?.scrollTo({ top: 0 });
  };

  return (
    <div
      id="mobile-categories-panel"
      data-testid="mobile-categories-panel"
      role="dialog"
      aria-modal="true"
      aria-label="Browse Categories"
      className="fixed inset-x-0 top-0 bottom-16 z-40 flex flex-col bg-white lg:hidden animate-fadeIn"
    >
      {/* Top Bar */}
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-gray-200 bg-white px-3">
        <div className="flex items-center gap-2">
          <LayoutGrid className="h-4 w-4 text-brand-900" />
          <span className="text-sm font-bold tracking-tight text-gray-900">Categories</span>
        </div>

        <button
          type="button"
          onClick={closeMobileCategories}
          aria-label="Close categories"
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded text-gray-700 hover:text-brand-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-900"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Open Search Box Row Directly Below Categories Header */}
      <div
        data-testid="mobile-categories-search-row"
        className="shrink-0 border-b border-gray-200 bg-white px-3 py-2"
      >
        <SearchBar
          className="max-w-full"
          placeholder="Search for kurtas, dresses, t-shirts, brands and more..."
          trendingSearches={globalSettings?.trendingSearches}
          popularCategories={popularCategories}
          onSearchSubmit={(submittedQuery) => {
            closeMobileCategories();
            router.push(`/search?q=${encodeURIComponent(submittedQuery)}`);
          }}
        />
      </div>

      {/* Strictly 2-Column Body: Left Category Names | Right Desktop-Style Divided Sections */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Column 1: Left Category Names */}
        <nav
          data-testid="mobile-categories-left-rail"
          aria-label="Mobile Category List"
          className="w-28 sm:w-36 shrink-0 h-full overflow-y-auto ateevra-scrollbar border-r border-gray-200 bg-white py-1"
        >
          {railCategories.map((cat) => {
            const isSelected = activeCategory.handle === cat.handle;
            return (
              <button
                key={cat.id || cat.handle}
                type="button"
                onClick={() => handleSelectCategory(cat.handle)}
                aria-current={isSelected ? 'true' : undefined}
                className={cn(
                  'flex w-full items-center justify-between px-3 py-3 text-left text-xs sm:text-sm transition-colors border-b border-gray-100',
                  isSelected
                    ? 'bg-brand-50 text-brand-900 font-semibold'
                    : 'text-gray-700 hover:bg-gray-50 hover:text-brand-900 font-medium'
                )}
              >
                <span className="line-clamp-2 leading-snug">{cat.name}</span>
                <ChevronRight
                  className={cn(
                    'h-3.5 w-3.5 shrink-0 ml-1',
                    isSelected ? 'text-brand-900' : 'text-gray-400'
                  )}
                />
              </button>
            );
          })}
        </nav>

        {/* Column 2: Right Multi-Section Divided Subcategories */}
        <div
          ref={rightPaneRef}
          data-testid="mobile-categories-right-content"
          className="flex-1 min-w-0 h-full overflow-y-auto ateevra-scrollbar bg-white px-3.5 py-4 space-y-5"
        >
          <MegaMenuGroupsList
            activeCategory={activeCategory}
            onSelect={closeMobileCategories}
            gridClassName="grid grid-cols-3 sm:grid-cols-4 gap-x-2.5 gap-y-4"
            tileSizeClass="h-14 w-14 sm:h-16 sm:w-16"
            divideSections
          />

          <MegaMenuFeaturedCards
            activeCategory={activeCategory}
            onSelect={closeMobileCategories}
            compact
          />

          <MegaMenuTrendingSection onSelect={closeMobileCategories} compact />
        </div>
      </div>

      {/* Compact Catalog Footer Strip inside Categories Overlay */}
      <div className="shrink-0 border-t border-gray-200 bg-gray-50/80 px-3.5 py-2.5 flex items-center justify-between text-xs">
        <span className="text-gray-500 truncate pr-2">
          {activeCategory.handle === 'all'
            ? 'Browsing full Ateevra catalog'
            : `All ${activeCategory.name}`}
        </span>
        <Link
          href={activeCategory.href}
          onClick={closeMobileCategories}
          className="font-semibold text-brand-900 hover:text-brand-950 flex items-center gap-1 shrink-0"
        >
          <span>
            {activeCategory.handle === 'all'
              ? 'View All Products'
              : `View All ${activeCategory.name}`}
          </span>
          <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
    </div>
  );
};
MobileCategorySheet.displayName = 'MobileCategorySheet';
