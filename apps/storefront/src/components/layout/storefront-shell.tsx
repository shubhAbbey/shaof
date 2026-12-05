'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { Header } from './header';
import { Footer } from './footer';
import { MobileBottomNav } from './mobile-bottom-nav';
import { MobileCategorySheet } from './mobile-category-sheet';
import { MiniPdpModal } from '../pdp/mini-pdp-modal';
import { AuthModal } from '../auth/auth-modal';
import { CartDrawer } from '../cart/cart-drawer';
import { AddressDrawer } from '../address/address-drawer';
import { CookieConsentBanner } from '../analytics/cookie-consent-banner';
import { StorefrontCmsProvider } from '../../context/storefront-cms-context';
import { cn } from '../../lib/utils';
import type { CmsCategoryNavItemDto, CmsFooterNavColumnDto, CmsGlobalSettingsDto } from '@ecom/types';

interface StorefrontShellProps {
  headerNav?: CmsCategoryNavItemDto[];
  footerNav?: CmsFooterNavColumnDto[];
  globalSettings?: CmsGlobalSettingsDto | null;
  children: React.ReactNode;
}

/**
 * StorefrontShell controls the outer chrome (consumer storefront header, footer, mobile bottom nav, drawers).
 * When navigating inside /admin or /merchant dashboards, the consumer storefront chrome
 * is completely suppressed so that administrative workspaces render strictly isolated layouts.
 */
export function StorefrontShell({
  headerNav,
  footerNav,
  globalSettings,
  children,
}: StorefrontShellProps) {
  const pathname = usePathname();
  const isDashboard = pathname ? pathname.startsWith('/admin') || pathname.startsWith('/merchant') : false;
  const hidesBottomNav = pathname
    ? pathname.startsWith('/checkout') || pathname.startsWith('/product/')
    : false;

  if (isDashboard) {
    return (
      <div className="flex-1 flex flex-col min-h-screen bg-slate-50 text-slate-900" data-testid="dashboard-root">
        {children}
      </div>
    );
  }

  return (
    <StorefrontCmsProvider
      headerNav={headerNav}
      footerNav={footerNav}
      globalSettings={globalSettings}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:rounded-md focus:bg-brand-900 focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-white focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-white"
      >
        Skip to main content
      </a>
      <Header navigation={headerNav} globalSettings={globalSettings} />
      <div
        id="main-content"
        tabIndex={-1}
        className={cn('flex-1 outline-none', !hidesBottomNav && 'pb-16 lg:pb-0')}
        data-testid="storefront-content"
      >
        {children}
      </div>
      <Footer navigation={footerNav} globalSettings={globalSettings} />
      <MobileCategorySheet navigation={headerNav} />
      <MobileBottomNav />
      <MiniPdpModal />
      <AuthModal />
      <CartDrawer />
      <AddressDrawer />
      <CookieConsentBanner />
    </StorefrontCmsProvider>
  );
}
