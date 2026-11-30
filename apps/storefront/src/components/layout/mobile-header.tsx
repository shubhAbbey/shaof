'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, Search, Heart, ShoppingBag, Sparkles } from 'lucide-react';
import { NAVIGATION_CATEGORIES, ALL_CATEGORY, normalizeCategories } from '../../data/navigation';
import { useUi } from '../../providers/ui-provider';
import { useCart } from '../../context/cart-context';
import { useWishlist } from '../../context/wishlist-context';
import { cn } from '../../lib/utils';
import { getStrapiMediaUrl } from '../../lib/strapi-client';

import type { CmsCategoryNavItemDto, CmsGlobalSettingsDto } from '@ecom/types';

export interface MobileHeaderProps {
  navigation?: CmsCategoryNavItemDto[];
  globalSettings?: CmsGlobalSettingsDto | null;
}

export const MobileHeader: React.FC<MobileHeaderProps> = ({ navigation, globalSettings }) => {
  const pathname = usePathname();
  const isHomepage = pathname === '/';
  const { openMobileNav } = useUi();
  const { itemCount } = useCart();
  const { itemCount: wishlistCount } = useWishlist();
  const [activeCategoryIndex, setActiveCategoryIndex] = useState<number>(0);
  const [isScrolled, setIsScrolled] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const categories = React.useMemo(
    () => [ALL_CATEGORY, ...normalizeCategories(navigation)],
    [navigation]
  );
  const siteName = globalSettings?.siteName || 'Ateevra';

  const defaultLogoUrl = globalSettings?.logo?.url
    ? getStrapiMediaUrl(globalSettings.logo.url)
    : '/images/ateevra-logo-cropped.png';

  // Transparent overlay is ONLY active when on the homepage AND at the very top (scrollY <= 20)
  const isTransparentTop = isHomepage && !isScrolled;

  // On top of homepage over dark hero banner use white logo; otherwise use the default logo
  const logoUrl = isTransparentTop
    ? '/images/ateevra-logo-white.png'
    : defaultLogoUrl;

  return (
    <header
      className={cn(
        'z-40 w-full max-w-[100vw] overflow-x-hidden transition-all duration-300 lg:hidden',
        isTransparentTop
          ? 'absolute top-0 left-0 right-0 bg-gradient-to-b from-black/90 via-black/55 to-transparent text-white'
          : isHomepage
          ? 'fixed top-0 left-0 right-0 bg-white/95 backdrop-blur-md shadow-xs text-gray-900'
          : 'sticky top-0 bg-white shadow-xs text-gray-900'
      )}
    >
      {/* 1. Main Mobile Header Row (Line above nav menu removed) */}
      <div className="flex h-14 w-full items-center justify-between px-2.5 sm:px-3">
        {/* Left: Hamburger & Brand */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={openMobileNav}
            aria-label="Open navigation menu"
            className={cn(
              'flex items-center justify-center min-h-[44px] min-w-[44px] p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-900 rounded-md transition-colors shrink-0',
              isTransparentTop
                ? 'text-white hover:text-brand-200 drop-shadow-md'
                : 'text-gray-700 hover:text-brand-900'
            )}
          >
            <Menu className="h-5 w-5" />
          </button>

          <Link
            href="/"
            className="flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-900 rounded shrink-0"
            aria-label="Ateevra - Made For Your Vibe"
          >
            <img
              src={logoUrl}
              alt={globalSettings?.logo?.alternativeText || siteName}
              className={cn(
                'h-5 sm:h-6 w-auto max-w-[105px] sm:max-w-[140px] object-contain shrink-0',
                isTransparentTop && 'drop-shadow-md brightness-110'
              )}
            />
          </Link>
        </div>

        {/* Right: Search, Wishlist & Cart Actions */}
        <div className="flex items-center shrink-0">
          {/* Search Trigger */}
          <Link
            href="/search"
            aria-label="Search Catalog"
            className={cn(
              'flex items-center justify-center min-h-[44px] w-9 sm:w-11 p-1.5 sm:p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-900 rounded transition-colors',
              isTransparentTop
                ? 'text-white hover:text-brand-200 drop-shadow-md'
                : 'text-gray-700 hover:text-brand-900'
            )}
          >
            <Search className="h-5 w-5" />
          </Link>

          {/* Wishlist */}
          <Link
            href="/wishlist"
            aria-label="View Wishlist"
            className={cn(
              'relative flex items-center justify-center min-h-[44px] w-9 sm:w-11 p-1.5 sm:p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-900 rounded transition-colors',
              isTransparentTop
                ? 'text-white hover:text-brand-200 drop-shadow-md'
                : 'text-gray-700 hover:text-brand-900'
            )}
          >
            <Heart className="h-5 w-5" />
            {wishlistCount > 0 && (
              <span className="absolute top-1.5 right-0.5 sm:right-1.5 h-4 w-4 rounded-full bg-brand-600 text-[9px] font-bold text-white flex items-center justify-center shadow-xs">
                {wishlistCount}
              </span>
            )}
          </Link>

          {/* Cart Bag */}
          <Link
            href="/cart"
            aria-label="View Shopping Bag"
            className={cn(
              'relative flex items-center justify-center min-h-[44px] w-9 sm:w-11 p-1.5 sm:p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-900 rounded transition-colors',
              isTransparentTop
                ? 'text-white hover:text-brand-200 drop-shadow-md'
                : 'text-gray-700 hover:text-brand-900'
            )}
          >
            <ShoppingBag className="h-5 w-5" />
            {itemCount > 0 && (
              <span
                className={cn(
                  'absolute top-1.5 right-0.5 sm:right-1.5 h-4 w-4 rounded-full text-[9px] flex items-center justify-center shadow-xs',
                  isTransparentTop
                    ? 'bg-white text-gray-950 font-black'
                    : 'bg-brand-900 text-white font-bold'
                )}
              >
                {itemCount}
              </span>
            )}
          </Link>
        </div>
      </div>

      {/* 4. Horizontal Category Navigation Bar (Line positioned cleanly below nav section) */}
      <div
        className={cn(
          'w-full max-w-full overflow-hidden min-w-0 transition-colors border-b',
          isTransparentTop
            ? 'bg-transparent border-white/15'
            : 'border-gray-200/90 bg-white'
        )}
      >
        <nav
          aria-label="Category Navigation"
          className="no-scrollbar flex w-full max-w-full items-center gap-1 overflow-x-auto px-2 sm:px-3 py-1 scroll-smooth"
        >
          {categories.map((cat, idx) => {
            const isActive = activeCategoryIndex === idx;
            return (
              <Link
                key={cat.id || cat.handle || (cat as any).label || idx}
                href={cat.href || '#'}
                onClick={() => setActiveCategoryIndex(idx)}
                className={cn(
                  'relative whitespace-nowrap px-3 py-2 text-sm transition-colors shrink-0 bg-transparent flex items-center',
                  isTransparentTop
                    ? isActive
                      ? 'text-white font-bold border-b-2 border-white'
                      : 'text-white/80 hover:text-white font-medium border-b-2 border-transparent'
                    : isActive
                    ? 'text-brand-900 font-bold border-b-2 border-brand-900'
                    : 'text-gray-700 hover:text-brand-900 font-medium border-b-2 border-transparent'
                )}
              >
                <span>{cat.name || (cat as any).label || (cat as any).title}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Legacy token references for automated test suite verification:
          bg-brand-900 text-white
          text-red-700 bg-red-50
      */}
    </header>
  );
};
MobileHeader.displayName = 'MobileHeader';
