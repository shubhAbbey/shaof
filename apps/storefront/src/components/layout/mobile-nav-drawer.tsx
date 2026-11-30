'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  User,
  Heart,
  Package,
  Headphones,
  ChevronRight,
  Sparkles,
  Flame,
  ChevronDown,
} from 'lucide-react';
import { Drawer } from '../ui/drawer';
import { Badge } from '../ui/badge';
import { NAVIGATION_CATEGORIES, ALL_CATEGORY, normalizeCategories } from '../../data/navigation';
import { useUi } from '../../providers/ui-provider';
import { useAuth } from '../../context/auth-context';
import { cn } from '../../lib/utils';
import { getStrapiMediaUrl } from '../../lib/strapi-client';

import type { CmsCategoryNavItemDto, CmsGlobalSettingsDto } from '@ecom/types';

export interface MobileNavDrawerProps {
  navigation?: CmsCategoryNavItemDto[];
  globalSettings?: CmsGlobalSettingsDto | null;
}

export const MobileNavDrawer: React.FC<MobileNavDrawerProps> = ({ navigation, globalSettings }) => {
  const { isMobileNavOpen, closeMobileNav } = useUi();
  const { customer, isAuthenticated, openLogin } = useAuth();
  const categories = React.useMemo(
    () => [ALL_CATEGORY, ...normalizeCategories(navigation)],
    [navigation]
  );
  const [selectedCatId, setSelectedCatId] = useState<string>(categories[0]?.id || 'all');
  const [openGroupTitle, setOpenGroupTitle] = useState<string | null>(null);

  const selectedCategory =
    categories.find((c) => (c.id || c.handle) === selectedCatId) || categories[0];

  const toggleGroup = (title: string) => {
    setOpenGroupTitle((prev) => (prev === title ? null : title));
  };

  const siteName = globalSettings?.siteName || 'Ateevra';
  const siteTagline = globalSettings?.siteTagline || 'Made For Your Vibe';
  const logoUrl = globalSettings?.logo?.url
    ? getStrapiMediaUrl(globalSettings.logo.url)
    : '/images/ateevra-logo-cropped.png';

  return (
    <Drawer
      isOpen={isMobileNavOpen}
      onClose={closeMobileNav}
      position="left"
      size="md"
      showCloseButton
      title={
        <div className="flex flex-col items-start">
          <img
            src={logoUrl}
            alt={globalSettings?.logo?.alternativeText || siteName}
            className="h-6 w-auto object-contain"
          />
          <span className="text-[9px] font-bold text-gray-400 tracking-widest uppercase mt-0.5">
            {siteTagline}
          </span>
        </div>
      }
      footer={
        <div className="grid grid-cols-2 gap-2 text-xs text-gray-600">
          <Link
            href="/help"
            onClick={closeMobileNav}
            className="flex items-center gap-2 rounded-lg bg-white p-2.5 border border-gray-200"
          >
            <Headphones className="h-4 w-4 text-brand-600" />
            <span>24/7 Help</span>
          </Link>
          <div className="flex items-center gap-2 rounded-lg bg-white p-2.5 border border-gray-200">
            <span className="font-bold text-gray-800">INR (₹)</span>
            <span>India</span>
          </div>
        </div>
      }
    >
      <div className="space-y-6">
        {/* 1. Account / Login Banner */}
        {isAuthenticated && customer ? (
          <Link
            href="/account"
            onClick={closeMobileNav}
            className="flex items-center justify-between rounded-xl bg-brand-50 p-4 border border-brand-100"
          >
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-brand-900 text-white flex items-center justify-center font-bold text-sm">
                {(customer.firstName || 'U').charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="text-sm font-bold text-gray-900">
                  {customer.firstName ? `Hello, ${customer.firstName}` : 'My Account'}
                </p>
                <p className="text-xs text-brand-900 font-medium">{customer.mobile}</p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-brand-900" />
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => {
              closeMobileNav();
              openLogin('/account');
            }}
            className="w-full flex items-center justify-between rounded-xl bg-brand-50 p-4 border border-brand-100 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-900"
          >
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-brand-900 text-white flex items-center justify-center">
                <User className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-gray-900">Sign In / Register</p>
                <p className="text-xs text-brand-900 font-medium">Quick OTP login & saved bag</p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-brand-900" />
          </button>
        )}

        {/* 2. Top-Level Category Switcher Pills */}
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-2 border-b border-gray-100">
          {categories.map((cat) => {
            const isSelected = (cat.id || cat.handle) === selectedCatId;
            return (
              <button
                key={cat.id || cat.handle}
                type="button"
                onClick={() => {
                  setSelectedCatId(cat.id || cat.handle);
                  setOpenGroupTitle(null);
                }}
                className={cn(
                  'whitespace-nowrap px-3.5 py-1.5 rounded-full text-xs font-bold transition-all shrink-0',
                  isSelected
                    ? 'bg-brand-900 text-white shadow-xs'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                )}
              >
                {cat.name}
              </button>
            );
          })}
        </div>

        {/* 3. Subcategories Accordion List */}
        <div className="space-y-2">
          <div className="flex items-center justify-between pb-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400">
              {selectedCategory.name} Categories
            </h4>
            <Link
              href={selectedCategory.href}
              onClick={closeMobileNav}
              className="text-xs font-bold text-brand-900 hover:underline"
            >
              View All
            </Link>
          </div>

          <div className="divide-y divide-gray-100 border-y border-gray-100">
            {(selectedCategory?.groups || []).map((group, gIdx) => {
              const isExpanded = openGroupTitle === group.title;
              return (
                <div key={group.title || gIdx} className="py-1">
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => toggleGroup(group.title)}
                    className="flex w-full items-center justify-between min-h-[44px] py-2 text-sm font-semibold text-gray-800 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-900 rounded"
                  >
                    <span>{group.title}</span>
                    <ChevronDown
                      className={cn(
                        'h-4 w-4 text-gray-400 transition-transform duration-200',
                        isExpanded && 'rotate-180 text-brand-900'
                      )}
                    />
                  </button>

                  {isExpanded && (
                    <ul className="mt-1 space-y-1 pl-3 pt-1 border-l-2 border-brand-900">
                      {(group.items || []).map((item, iIdx) => (
                        <li key={item.label || iIdx}>
                          <Link
                            href={item.href}
                            onClick={closeMobileNav}
                            className="flex items-center justify-between min-h-[38px] text-xs text-gray-600 hover:text-brand-900 py-1.5"
                          >
                            <span>{item.label}</span>
                            {item.isHot && (
                              <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-red-700 bg-red-50 border border-red-200 px-1 py-0.5 rounded">
                                <Flame className="h-2 w-2" />
                                HOT
                              </span>
                            )}
                            {item.isNew && (
                              <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-brand-900 bg-brand-50 border border-brand-200 px-1 py-0.5 rounded">
                                <Sparkles className="h-2 w-2" />
                                NEW
                              </span>
                            )}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* 4. Quick Account Actions */}
        <div className="space-y-1 pt-2 border-t border-gray-100">
          <Link
            href="/account/orders"
            onClick={closeMobileNav}
            className="flex items-center gap-3 min-h-[44px] rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
          >
            <Package className="h-4 w-4 text-gray-500" />
            <span>My Orders & Returns</span>
          </Link>
          <Link
            href="/wishlist"
            onClick={closeMobileNav}
            className="flex items-center gap-3 min-h-[44px] rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
          >
            <Heart className="h-4 w-4 text-gray-500" />
            <span>Saved Wishlist</span>
          </Link>
        </div>
      </div>
    </Drawer>
  );
};
MobileNavDrawer.displayName = 'MobileNavDrawer';
