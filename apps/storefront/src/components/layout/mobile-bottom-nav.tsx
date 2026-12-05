'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Flame, Home, LayoutGrid, ShoppingBag, User } from 'lucide-react';
import { useUi } from '../../providers/ui-provider';
import { useCart } from '../../context/cart-context';
import { cn } from '../../lib/utils';

const HIDDEN_BOTTOM_NAV_PREFIXES = ['/checkout', '/product/'];

/**
 * Sticky bottom navigation bar rendered exclusively on msite (< 1024px).
 * Provides quick switching between Home, Categories (2-column overlay), Trends, Cart, and Me.
 */
export const MobileBottomNav: React.FC = () => {
  const pathname = usePathname();
  const { isMobileCategoriesOpen, closeMobileCategories, toggleMobileCategories } = useUi();
  const { itemCount } = useCart();

  const shouldHide = HIDDEN_BOTTOM_NAV_PREFIXES.some((prefix) =>
    pathname?.startsWith(prefix)
  );
  if (shouldHide) return null;

  const isHomeActive = !isMobileCategoriesOpen && pathname === '/';
  const isCategoriesActive =
    isMobileCategoriesOpen || Boolean(pathname?.startsWith('/category'));
  const isTrendsActive =
    !isMobileCategoriesOpen &&
    Boolean(pathname?.startsWith('/trends') || pathname?.startsWith('/collections'));
  const isCartActive = !isMobileCategoriesOpen && Boolean(pathname?.startsWith('/cart'));
  const isMeActive =
    !isMobileCategoriesOpen &&
    Boolean(
      pathname?.startsWith('/account') ||
        pathname === '/login' ||
        pathname === '/register'
    );

  const tabClass = (active: boolean) =>
    cn(
      'relative flex flex-col items-center justify-center gap-0.5 text-[11px] leading-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-900',
      active ? 'text-brand-900 font-semibold' : 'text-gray-600 hover:text-brand-900 font-medium'
    );

  const activeTopIndicator = (active: boolean) =>
    active ? (
      <span
        className="absolute top-0 left-1/2 -translate-x-1/2 h-0.5 w-7 rounded-full bg-brand-900"
        aria-hidden="true"
      />
    ) : null;

  return (
    <nav
      data-testid="mobile-bottom-nav"
      aria-label="Mobile Bottom Navigation"
      className="fixed bottom-0 left-0 right-0 z-50 h-16 border-t border-gray-200 bg-white/95 backdrop-blur-md shadow-[0_-2px_12px_rgba(0,0,0,0.06)] lg:hidden"
    >
      <div className="grid h-full grid-cols-5">
        {/* 1. Home */}
        <Link href="/" onClick={closeMobileCategories} className={tabClass(isHomeActive)}>
          {activeTopIndicator(isHomeActive)}
          <Home className="h-5 w-5" strokeWidth={isHomeActive ? 2.25 : 1.75} />
          <span>Home</span>
        </Link>

        {/* 2. Categories (Opens 2-column dropdown overlay) */}
        <button
          type="button"
          onClick={toggleMobileCategories}
          aria-expanded={isMobileCategoriesOpen}
          aria-controls="mobile-categories-panel"
          className={tabClass(isCategoriesActive)}
        >
          {activeTopIndicator(isCategoriesActive)}
          <LayoutGrid className="h-5 w-5" strokeWidth={isCategoriesActive ? 2.25 : 1.75} />
          <span>Categories</span>
        </button>

        {/* 3. Trends */}
        <Link href="/trends" onClick={closeMobileCategories} className={tabClass(isTrendsActive)}>
          {activeTopIndicator(isTrendsActive)}
          <Flame className="h-5 w-5" strokeWidth={isTrendsActive ? 2.25 : 1.75} />
          <span>Trends</span>
        </Link>

        {/* 4. Cart */}
        <Link href="/cart" onClick={closeMobileCategories} className={tabClass(isCartActive)}>
          {activeTopIndicator(isCartActive)}
          <div className="relative">
            <ShoppingBag className="h-5 w-5" strokeWidth={isCartActive ? 2.25 : 1.75} />
            {itemCount > 0 && (
              <span className="absolute -top-1.5 -right-2 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-900 px-1 text-[9px] font-bold text-white">
                {itemCount}
              </span>
            )}
          </div>
          <span>Cart</span>
        </Link>

        {/* 5. Me */}
        <Link href="/account" onClick={closeMobileCategories} className={tabClass(isMeActive)}>
          {activeTopIndicator(isMeActive)}
          <User className="h-5 w-5" strokeWidth={isMeActive ? 2.25 : 1.75} />
          <span>Me</span>
        </Link>
      </div>
    </nav>
  );
};
MobileBottomNav.displayName = 'MobileBottomNav';
