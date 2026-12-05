'use client';

import React, { useState, useRef } from 'react';
import Link from 'next/link';
import { User, Heart, ShoppingBag, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { Container } from '../ui/container';
import { Badge } from '../ui/badge';
import { SearchBar } from './search-bar';
import { MegaMenu } from './mega-menu';
import { NAVIGATION_CATEGORIES, ALL_CATEGORY, normalizeCategories } from '../../data/navigation';
import { useUi } from '../../providers/ui-provider';
import { useAuth } from '../../context/auth-context';
import { useCart } from '../../context/cart-context';
import { useWishlist } from '../../context/wishlist-context';
import { cn } from '../../lib/utils';
import { getStrapiMediaUrl } from '../../lib/strapi-client';

import type { CmsCategoryNavItemDto, CmsGlobalSettingsDto } from '@ecom/types';

export interface DesktopHeaderProps {
  navigation?: CmsCategoryNavItemDto[];
  globalSettings?: CmsGlobalSettingsDto | null;
}

export const DesktopHeader: React.FC<DesktopHeaderProps> = ({ navigation, globalSettings }) => {
  const { customer, isAuthenticated, openLogin } = useAuth();
  const { itemCount } = useCart();
  const { itemCount: wishlistCount } = useWishlist();
  const [activeCategoryIndex, setActiveCategoryIndex] = useState<number | null>(null);
  const [selectedCategoryIndex, setSelectedCategoryIndex] = useState<number>(0);

  const [arrowOffset, setArrowOffset] = useState<number>(100);
  const [canScrollLeft, setCanScrollLeft] = useState<boolean>(false);
  const [canScrollRight, setCanScrollRight] = useState<boolean>(false);
  const navContainerRef = useRef<HTMLDivElement>(null);

  const categoryTabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const categories = React.useMemo(
    () => [ALL_CATEGORY, ...normalizeCategories(navigation)],
    [navigation]
  );

  const updateNavScrollButtons = React.useCallback(() => {
    const el = navContainerRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    setCanScrollLeft(maxScroll > 2 && el.scrollLeft > 2);
    setCanScrollRight(maxScroll > 2 && el.scrollLeft < maxScroll - 2);
  }, []);

  React.useEffect(() => {
    updateNavScrollButtons();
    const el = navContainerRef.current;
    if (!el) return;
    el.addEventListener('scroll', updateNavScrollButtons, { passive: true });
    window.addEventListener('resize', updateNavScrollButtons);
    let ro: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(updateNavScrollButtons);
      ro.observe(el);
    }
    return () => {
      el.removeEventListener('scroll', updateNavScrollButtons);
      window.removeEventListener('resize', updateNavScrollButtons);
      ro?.disconnect();
    };
  }, [categories.length, updateNavScrollButtons]);
  const cmsPopularCategories = React.useMemo(
    () =>
      Array.isArray(navigation) && navigation.length > 0
        ? normalizeCategories(navigation)
            .slice(0, 6)
            .map((c) => ({ name: c.name, href: c.href }))
        : undefined,
    [navigation]
  );

  const siteTagline = globalSettings?.siteTagline || 'Made For Your Vibe';
  const siteName = globalSettings?.siteName || 'Ateevra';
  // On maroon desktop header surface (#881337), always use high-contrast white Ateevra brand wordmark
  const logoUrl = '/images/ateevra-logo-white.png';

  const handleCategoryHover = (index: number) => {
    setActiveCategoryIndex(index);
    const tabEl = categoryTabRefs.current[index];
    const navEl = navContainerRef.current;
    if (tabEl && navEl) {
      const tabRect = tabEl.getBoundingClientRect();
      const navRect = navEl.getBoundingClientRect();
      setArrowOffset(tabRect.left - navRect.left + tabRect.width / 2);
    }
  };

  const handleCategoryKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const nextIdx = (idx + 1) % categories.length;
      categoryTabRefs.current[nextIdx]?.focus();
      handleCategoryHover(nextIdx);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prevIdx = (idx - 1 + categories.length) % categories.length;
      categoryTabRefs.current[prevIdx]?.focus();
      handleCategoryHover(prevIdx);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      handleCategoryHover(idx);
      requestAnimationFrame(() => {
        const firstLink = document.querySelector<HTMLAnchorElement>('#megamenu-panel a');
        firstLink?.focus();
      });
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setActiveCategoryIndex(null);
      categoryTabRefs.current[idx]?.focus();
    }
  };

  const handleScrollNav = (direction: 'left' | 'right') => {
    if (navContainerRef.current) {
      const scrollAmount = direction === 'left' ? -200 : 200;
      navContainerRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-40 hidden w-full bg-brand-900 text-white shadow-sm lg:block">
      {/* 1. Compact Main Brand, Search Bar & Action Icons */}
      <div className="border-b border-white/10 py-2">
        <Container size="full" className="flex items-center justify-between gap-6">
          {/* Ateevra Primary White Brand Logo on Maroon Header */}
          <Link
            href="/"
            className="flex flex-col items-start shrink-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded px-0.5"
            aria-label="Ateevra - Made For Your Vibe"
          >
            <div className="h-6 flex items-center">
              <img
                src={logoUrl}
                alt={globalSettings?.logo?.alternativeText || siteName}
                className="h-5 md:h-6 w-auto object-contain transition-opacity group-hover:opacity-90"
              />
            </div>
            <span className="text-[8px] font-semibold text-white/80 tracking-widest uppercase mt-0.5 m-auto leading-none">
              {siteTagline}
            </span>
          </Link>

          {/* Desktop Search Bar */}
          <div className="flex-1 max-w-2xl">
            <SearchBar
              variant="maroon"
              trendingSearches={globalSettings?.trendingSearches}
              popularCategories={cmsPopularCategories}
            />
          </div>

          {/* Action Icons */}
          <div className="flex items-center gap-5 shrink-0">
            {/* Account */}
            {isAuthenticated && customer ? (
              <Link
                href="/account"
                className="flex flex-col items-center text-white/90 hover:text-white transition-colors group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded px-1 py-0.5"
                title={customer.firstName ? `Signed in as ${customer.firstName}` : 'My Account'}
              >
                <User className="h-[18px] w-[18px] text-white group-hover:scale-105 transition-transform" />
                <span className="text-[10px] font-medium mt-0.5 text-white truncate max-w-[64px] leading-tight">
                  {customer.firstName || 'Account'}
                </span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => openLogin('/account')}
                className="flex flex-col items-center text-white/90 hover:text-white transition-colors group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded px-1 py-0.5"
                aria-label="Sign In or Register"
              >
                <User className="h-[18px] w-[18px] group-hover:scale-105 transition-transform" />
                <span className="text-[10px] font-medium mt-0.5 leading-tight">Sign In</span>
              </button>
            )}

            {/* Wishlist */}
            <Link
              href="/wishlist"
              className="flex flex-col items-center text-white/90 hover:text-white transition-colors group relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded px-1 py-0.5"
            >
              <div className="relative">
                <Heart className="h-[18px] w-[18px] group-hover:scale-105 transition-transform" />
                {wishlistCount > 0 && (
                  <span className="absolute -top-1.5 -right-2 h-4 w-4 rounded-full bg-white text-[10px] font-bold text-brand-900 flex items-center justify-center shadow-2xs">
                    {wishlistCount}
                  </span>
                )}
              </div>
              <span className="text-[10px] font-medium mt-0.5 leading-tight">Wishlist</span>
            </Link>

            {/* Cart / Bag Button */}
            <Link
              href="/cart"
              aria-label="View Shopping Bag"
              className="flex flex-col items-center text-white/90 hover:text-white transition-colors group relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded px-1 py-0.5"
            >
              <div className="relative">
                <ShoppingBag className="h-[18px] w-[18px] group-hover:scale-105 transition-transform" />
                {itemCount > 0 && (
                  <span className="absolute -top-1.5 -right-2 h-4 w-4 rounded-full bg-white text-[10px] font-bold text-brand-900 flex items-center justify-center shadow-2xs">
                    {itemCount}
                  </span>
                )}
              </div>
              <span className="text-[10px] font-medium mt-0.5 leading-tight">Bag</span>
            </Link>
          </div>
        </Container>
      </div>

      {/* 2. Compact Horizontal Category Navigation Bar */}
      <div className="relative border-b border-black/15 bg-brand-900">
        <Container size="full" className="relative flex items-center justify-between">
          {/* Scroll Left Button (only rendered when categories overflow horizontally) */}
          {canScrollLeft && (
            <button
              type="button"
              onClick={() => handleScrollNav('left')}
              aria-label="Scroll categories left"
              data-testid="nav-scroll-left"
              className="absolute left-1 z-10 hidden rounded-full bg-brand-800/95 p-1 text-white shadow-md border border-white/25 hover:bg-white hover:text-brand-900 md:flex"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}

          {/* Categories List */}
          <nav
            ref={navContainerRef}
            aria-label="Primary Categories"
            className="no-scrollbar flex w-full items-center gap-1 overflow-x-auto scroll-smooth"
          >
            {categories.map((cat, idx) => {
              const isActive =
                (activeCategoryIndex !== null ? activeCategoryIndex : selectedCategoryIndex) === idx;
              return (
                <button
                  key={cat.id || cat.handle || (cat as any).label || idx}
                  id={`nav-tab-${cat.handle}`}
                  ref={(el) => {
                    categoryTabRefs.current[idx] = el;
                  }}
                  type="button"
                  aria-haspopup="true"
                  aria-expanded={isActive}
                  aria-controls={`megamenu-${cat.handle}`}
                  onMouseEnter={() => handleCategoryHover(idx)}
                  onFocus={() => handleCategoryHover(idx)}
                  onClick={() => {
                    setSelectedCategoryIndex(idx);
                    handleCategoryHover(idx);
                  }}
                  onKeyDown={(e) => handleCategoryKeyDown(e, idx)}
                  className={cn(
                    'group relative inline-flex items-center whitespace-nowrap px-3.5 py-2 text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white bg-transparent first:pl-1',
                    isActive ? 'text-white font-semibold' : 'text-white/80 hover:text-white font-medium'
                  )}
                >
                  <span>{cat.name || (cat as any).label || (cat as any).title}</span>
                  {/* Crisp white active bottom border indicator on maroon surface */}
                  {isActive && (
                    <span
                      className="absolute bottom-0 left-2 right-2 group-first:left-0 h-0.5 bg-white rounded-full"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Scroll Right Button (only rendered when categories overflow horizontally) */}
          {canScrollRight && (
            <button
              type="button"
              onClick={() => handleScrollNav('right')}
              aria-label="Scroll categories right"
              data-testid="nav-scroll-right"
              className="absolute right-1 z-10 hidden rounded-full bg-brand-800/95 p-1 text-white shadow-md border border-white/25 hover:bg-white hover:text-brand-900 md:flex"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          )}
        </Container>

        {/* Mega Menu Dropdown */}
        {activeCategoryIndex !== null && categories[activeCategoryIndex] && (
          <MegaMenu
            category={categories[activeCategoryIndex]}
            allCategories={categories}
            isOpen={activeCategoryIndex !== null}
            onClose={(restoreFocus = true) => {
              const currentIdx = activeCategoryIndex;
              setActiveCategoryIndex(null);
              if (restoreFocus && currentIdx !== null) {
                categoryTabRefs.current[currentIdx]?.focus();
              }
            }}
            arrowOffset={arrowOffset}
          />
        )}
      </div>
    </header>
  );
};
DesktopHeader.displayName = 'DesktopHeader';
