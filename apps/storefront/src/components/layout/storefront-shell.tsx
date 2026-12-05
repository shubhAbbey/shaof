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
    <StorefrontCmsProvider footerNav={footerNav} globalSettings={globalSettings}>
      <Header navigation={headerNav} globalSettings={globalSettings} />
      <div
        className={cn('flex-1', !hidesBottomNav && 'pb-16 lg:pb-0')}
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
    </StorefrontCmsProvider>
  );
}
