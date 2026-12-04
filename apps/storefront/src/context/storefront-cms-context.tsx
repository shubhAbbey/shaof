'use client';

import React, { createContext, useContext } from 'react';
import type { CmsFooterNavColumnDto, CmsGlobalSettingsDto } from '@ecom/types';

interface StorefrontCmsContextValue {
  footerNav: CmsFooterNavColumnDto[];
  globalSettings: CmsGlobalSettingsDto | null;
}

const StorefrontCmsContext = createContext<StorefrontCmsContextValue>({
  footerNav: [],
  globalSettings: null,
});

export function StorefrontCmsProvider({
  footerNav = [],
  globalSettings = null,
  children,
}: {
  footerNav?: CmsFooterNavColumnDto[];
  globalSettings?: CmsGlobalSettingsDto | null;
  children: React.ReactNode;
}) {
  return (
    <StorefrontCmsContext.Provider value={{ footerNav, globalSettings }}>
      {children}
    </StorefrontCmsContext.Provider>
  );
}

export function useStorefrontCms() {
  return useContext(StorefrontCmsContext);
}
