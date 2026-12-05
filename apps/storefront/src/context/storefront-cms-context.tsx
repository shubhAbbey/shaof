'use client';

import React, { createContext, useContext } from 'react';
import type {
  CmsCategoryNavItemDto,
  CmsFooterNavColumnDto,
  CmsGlobalSettingsDto,
} from '@ecom/types';

interface StorefrontCmsContextValue {
  headerNav: CmsCategoryNavItemDto[];
  footerNav: CmsFooterNavColumnDto[];
  globalSettings: CmsGlobalSettingsDto | null;
}

const StorefrontCmsContext = createContext<StorefrontCmsContextValue>({
  headerNav: [],
  footerNav: [],
  globalSettings: null,
});

export function StorefrontCmsProvider({
  headerNav = [],
  footerNav = [],
  globalSettings = null,
  children,
}: {
  headerNav?: CmsCategoryNavItemDto[];
  footerNav?: CmsFooterNavColumnDto[];
  globalSettings?: CmsGlobalSettingsDto | null;
  children: React.ReactNode;
}) {
  return (
    <StorefrontCmsContext.Provider value={{ headerNav, footerNav, globalSettings }}>
      {children}
    </StorefrontCmsContext.Provider>
  );
}

export function useStorefrontCms() {
  return useContext(StorefrontCmsContext);
}
