'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { NavCategory, NavLinkItem } from '../../types/navigation';
import { Badge } from '../ui/badge';
import { ArrowRight, Sparkles, Flame, LayoutGrid, ChevronRight } from 'lucide-react';
import { getStrapiMediaUrl } from '../../lib/strapi-client';
import { useStorefrontCms } from '../../context/storefront-cms-context';
import { cn } from '../../lib/utils';

export interface MegaMenuProps {
  category: NavCategory;
  allCategories?: NavCategory[];
  isOpen: boolean;
  onClose: (restoreFocus?: boolean | React.MouseEvent) => void;
  arrowOffset?: number;
}

export function renderMegaMenuCircularTile(
  item: NavLinkItem,
  idx: number,
  _catHandle: string,
  onSelect: () => void,
  sizeClass = 'h-16 w-16'
) {
  const resolvedImg = item.image ? getStrapiMediaUrl(item.image) || item.image : undefined;
  const initials = (item.label || '')
    .split(/[\s/&+-]+/)
    .map((w) => w.replace(/[^a-zA-Z0-9]/g, ''))
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  return (
    <Link
      key={item.href + item.label + idx}
      href={item.href}
      onClick={onSelect}
      className="group relative flex flex-col items-center text-center gap-1.5"
    >
      <div
        className={cn(
          'relative rounded-full overflow-hidden border border-gray-200 bg-brand-50/50 flex items-center justify-center transition-all group-hover:border-brand-900 group-hover:ring-2 group-hover:ring-brand-900/20',
          sizeClass
        )}
      >
        {resolvedImg ? (
          <Image
            src={resolvedImg}
            alt={item.label}
            fill
            sizes="72px"
            className="object-cover object-center group-hover:scale-105 transition-transform duration-200"
          />
        ) : (
          <span className="text-xs font-bold tracking-wider text-brand-900">
            {initials || <LayoutGrid className="h-4 w-4" />}
          </span>
        )}
      </div>
      {(item.isHot || item.isNew) && (
        <span
          className={cn(
            'absolute -top-1 right-1 inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-[9px] font-bold leading-none shadow-sm border',
            item.isHot
              ? 'text-red-700 bg-red-50 border-red-200'
              : 'text-brand-900 bg-brand-50 border-brand-200'
          )}
        >
          {item.isHot ? 'HOT' : 'NEW'}
        </span>
      )}
      <span className="text-[11px] font-medium text-gray-700 group-hover:text-brand-900 line-clamp-2 leading-tight">
        {item.label}
      </span>
    </Link>
  );
}

interface MegaMenuContentProps {
  activeCategory: NavCategory;
  onSelect: () => void;
  gridClassName?: string;
  tileSizeClass?: string;
  divideSections?: boolean;
}

/** Shared grouped subcategory rows with circular tiles used by desktop MegaMenu and mobile 2-col Categories. */
export const MegaMenuGroupsList: React.FC<MegaMenuContentProps> = ({
  activeCategory,
  onSelect,
  gridClassName = 'grid grid-cols-5 2xl:grid-cols-6 gap-x-3 gap-y-4',
  tileSizeClass = 'h-16 w-16',
  divideSections = false,
}) => (
  <>
    {(activeCategory.groups || []).map((group, gIdx) => (
      <div
        key={group.title || gIdx}
        className={cn(
          'space-y-3',
          divideSections && 'border-b border-gray-200 pb-5 last:border-b-0 last:pb-0'
        )}
      >
        <div className="flex items-center justify-between border-b border-gray-100 pb-1.5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-gray-900">
            {group.title}
          </h4>
          <Link
            href={activeCategory.href}
            onClick={onSelect}
            className="text-[11px] font-semibold text-brand-900 hover:underline flex items-center gap-0.5"
          >
            <span>Shop</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
        <div className={gridClassName}>
          {(group.items || []).map((item, iIdx) =>
            renderMegaMenuCircularTile(item, iIdx, activeCategory.handle, onSelect, tileSizeClass)
          )}
        </div>
      </div>
    ))}
  </>
);

/** Shared featured collection highlight cards for MegaMenu and mobile Categories sheet. */
export const MegaMenuFeaturedCards: React.FC<{
  activeCategory: NavCategory;
  onSelect: () => void;
  compact?: boolean;
}> = ({ activeCategory, onSelect, compact = false }) => {
  if (!activeCategory.featured || activeCategory.featured.length === 0) return null;
  return (
    <div className="border-t border-gray-200 pt-4 space-y-3">
      <h4 className="text-xs font-bold uppercase tracking-wider text-gray-900">
        Featured Highlights
      </h4>
      <div className={cn('grid gap-3', compact ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-2')}>
        {activeCategory.featured.map((feat, fIdx) => (
          <Link
            key={feat.title || fIdx}
            href={feat.href}
            onClick={onSelect}
            className="group flex items-center gap-3 overflow-hidden rounded-lg border border-gray-200 bg-gray-50/70 p-2.5 transition-all hover:border-brand-900/40 hover:bg-brand-50/20 hover:shadow-sm"
          >
            <div className="relative h-14 w-12 sm:h-16 sm:w-14 rounded-lg overflow-hidden shrink-0 border border-gray-200 bg-brand-50/70 flex items-center justify-center">
              {feat.image ? (
                <Image
                  src={getStrapiMediaUrl(feat.image) || feat.image}
                  alt={feat.title}
                  fill
                  sizes="56px"
                  className="object-cover object-center group-hover:scale-105 transition-transform"
                />
              ) : (
                <Sparkles className="h-5 w-5 text-brand-900" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              {feat.badge && (
                <Badge variant="brand" size="sm" className="mb-1">
                  {feat.badge}
                </Badge>
              )}
              <h5 className="text-xs font-bold text-gray-900 group-hover:text-brand-900 transition-colors line-clamp-1">
                {feat.title}
              </h5>
              <div className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-brand-900">
                <span>Explore Collection</span>
                <ArrowRight className="h-3 w-3" />
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};

/** Shared Trending Now strip populated strictly from CMS globalSettings.trendingSearches. */
export const MegaMenuTrendingSection: React.FC<{
  onSelect: () => void;
  compact?: boolean;
}> = ({ onSelect }) => {
  const { globalSettings } = useStorefrontCms();
  const trending = Array.isArray(globalSettings?.trendingSearches)
    ? globalSettings.trendingSearches.filter(Boolean)
    : [];

  if (trending.length === 0) {
    return null;
  }

  return (
    <div className="border-t border-gray-200 pt-4 pb-2">
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-xs font-bold uppercase tracking-wider text-gray-900 flex items-center gap-1.5">
          <Flame className="h-3.5 w-3.5 text-brand-900" />
          <span>Trending Now</span>
        </h4>
      </div>
      <div className="flex flex-wrap gap-2">
        {trending.map((term) => (
          <Link
            key={term}
            href={`/search?q=${encodeURIComponent(term)}`}
            onClick={onSelect}
            className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-medium text-gray-700 hover:border-brand-900/40 hover:bg-brand-50/40 hover:text-brand-900 transition-colors"
          >
            <Sparkles className="h-3 w-3 text-brand-900" />
            <span>{term}</span>
          </Link>
        ))}
      </div>
    </div>
  );
};

export const MegaMenu: React.FC<MegaMenuProps> = ({
  category,
  allCategories = [],
  isOpen,
  onClose,
}) => {
  const isAllMode = category.handle === 'all';
  const railCategories = allCategories.filter(
    (c) => (c.groups && c.groups.length > 0) || (c.featured && c.featured.length > 0)
  );
  const defaultRailHandle = category.handle;

  const [railSelection, setRailSelection] = useState<{
    forPropHandle: string;
    selectedHandle: string;
  }>({
    forPropHandle: category.handle,
    selectedHandle: defaultRailHandle,
  });

  const panelRef = useRef<HTMLDivElement | null>(null);
  const [panelHeight, setPanelHeight] = useState<number | null>(null);

  useEffect(() => {
    setRailSelection({
      forPropHandle: category.handle,
      selectedHandle: defaultRailHandle,
    });
  }, [category.handle, defaultRailHandle, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const updateHeight = () => {
      const el = panelRef.current;
      if (!el) return;
      const top = el.getBoundingClientRect().top;
      setPanelHeight(Math.max(320, Math.floor(window.innerHeight - top)));
    };
    updateHeight();
    window.addEventListener('resize', updateHeight);
    window.addEventListener('scroll', updateHeight, { passive: true });
    return () => {
      window.removeEventListener('resize', updateHeight);
      window.removeEventListener('scroll', updateHeight);
    };
  }, [isOpen, category.handle]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const currentRailHandle =
    railSelection.forPropHandle === category.handle
      ? railSelection.selectedHandle
      : defaultRailHandle;

  const activeContentCategory =
    railCategories.find((c) => c.handle === currentRailHandle) || category;

  const hasSubmenu =
    (activeContentCategory.groups && activeContentCategory.groups.length > 0) ||
    (activeContentCategory.featured && activeContentCategory.featured.length > 0);
  if (!hasSubmenu) return null;

  // Deduplicated visual tiles for the middle "NEW IN" circular overview column
  const seenLabels = new Set<string>();
  const overviewItems: NavLinkItem[] = [];
  for (const grp of activeContentCategory.groups || []) {
    for (const item of grp.items || []) {
      const key = item.label.toLowerCase();
      if (!seenLabels.has(key)) {
        seenLabels.add(key);
        overviewItems.push(item);
      }
    }
  }
  // When viewing 'All' or a compact category, enrich overview items from child categories so the column fills nicely
  if (activeContentCategory.handle === 'all' || overviewItems.length < 10) {
    for (const cat of railCategories) {
      if (cat.handle === 'all' || cat.handle === activeContentCategory.handle) continue;
      for (const grp of cat.groups || []) {
        for (const item of grp.items || []) {
          if (activeContentCategory.handle !== 'all' && overviewItems.length >= 12) break;
          const key = item.label.toLowerCase();
          if (!seenLabels.has(key)) {
            seenLabels.add(key);
            overviewItems.push(item);
          }
        }
      }
    }
  }

  const handleSelectClose = () => onClose(false);

  const renderOverviewColumn = (colSpanClass: string) => (
    <div
      data-testid="megamenu-overview-column"
      className={cn(
        colSpanClass,
        'h-full overflow-y-auto ateevra-scrollbar border-r border-gray-200 px-5'
      )}
    >
      <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-900 mb-4 sticky top-0 bg-white py-1 z-10">
        <LayoutGrid className="h-3.5 w-3.5" />
        <span>
          {activeContentCategory.handle === 'all'
            ? 'New In & Highlights'
            : `New In · ${activeContentCategory.name}`}
        </span>
      </div>

      <div className="grid grid-cols-3 2xl:grid-cols-4 gap-x-3 gap-y-5 pb-3">
        {/* View All Circle */}
        <Link
          href={activeContentCategory.href}
          onClick={handleSelectClose}
          className="group flex flex-col items-center text-center gap-1.5"
        >
          <div className="h-16 w-16 rounded-full border border-gray-200 bg-gray-100 flex items-center justify-center text-gray-700 group-hover:border-brand-900 group-hover:bg-brand-50 group-hover:text-brand-900 transition-colors">
            <LayoutGrid className="h-5 w-5" />
          </div>
          <span className="text-[11px] font-medium text-gray-700 group-hover:text-brand-900">
            View All
          </span>
        </Link>

        {overviewItems.map((item, idx) =>
          renderMegaMenuCircularTile(
            item,
            idx,
            activeContentCategory.handle,
            handleSelectClose,
            'h-16 w-16'
          )
        )}
      </div>
    </div>
  );

  const renderDetailedGroupsColumn = (colSpanClass: string, showFeaturedCards: boolean) => (
    <div
      data-testid="megamenu-details-column"
      className={cn(
        colSpanClass,
        'h-full overflow-y-auto ateevra-scrollbar pl-5 pr-1 space-y-6'
      )}
    >
      <MegaMenuGroupsList
        activeCategory={activeContentCategory}
        onSelect={handleSelectClose}
      />

      {showFeaturedCards && (
        <MegaMenuFeaturedCards
          activeCategory={activeContentCategory}
          onSelect={handleSelectClose}
        />
      )}

      <MegaMenuTrendingSection onSelect={handleSelectClose} />
    </div>
  );

  return (
    <div
      id="megamenu-panel"
      ref={panelRef}
      style={{ height: panelHeight ? `${panelHeight}px` : 'calc(100vh - 156px)' }}
      className="absolute left-0 right-0 top-full z-40 w-full animate-fadeIn shadow-2xl transition-all flex flex-col overflow-hidden bg-white border-b border-gray-200 backdrop-blur-md"
      role="region"
      aria-labelledby={`nav-tab-${category.handle}`}
      aria-label={`${category.name} Mega Menu`}
      onMouseLeave={() => onClose(false)}
    >
      <div className="mx-auto w-full max-w-full px-4 sm:px-6 lg:px-8 pt-5 pb-4 flex-1 flex flex-col min-h-0">
        {/* Always show left category rail when categories exist, with active selection matched to hovered top/rail category */}
        <div className="grid grid-cols-12 flex-1 min-h-0">
          {railCategories.length > 0 && (
            <div
              data-testid="megamenu-all-vertical-rail"
              className="col-span-2 h-full overflow-y-auto ateevra-scrollbar border-r border-gray-200 pr-2 space-y-0.5"
            >
              {railCategories.map((railCat) => {
                const isRailActive = activeContentCategory.handle === railCat.handle;
                return (
                  <Link
                    key={railCat.id || railCat.handle}
                    href={railCat.href}
                    onMouseEnter={() =>
                      setRailSelection({
                        forPropHandle: category.handle,
                        selectedHandle: railCat.handle,
                      })
                    }
                    onFocus={() =>
                      setRailSelection({
                        forPropHandle: category.handle,
                        selectedHandle: railCat.handle,
                      })
                    }
                    onClick={() => onClose(false)}
                    className={cn(
                      'flex items-center justify-between px-3 py-2.5 text-sm transition-colors',
                      isRailActive
                        ? 'bg-brand-50 text-brand-900 font-semibold'
                        : 'text-gray-700 hover:bg-gray-50 hover:text-brand-900 font-medium'
                    )}
                  >
                    <span className="truncate">{railCat.name}</span>
                    <ChevronRight
                      className={cn(
                        'h-3.5 w-3.5 shrink-0 transition-transform',
                        isRailActive ? 'text-brand-900 translate-x-0.5' : 'text-gray-400'
                      )}
                    />
                  </Link>
                );
              })}
            </div>
          )}

          <div className={cn(railCategories.length > 0 ? 'col-span-10' : 'col-span-12', 'h-full min-h-0 grid grid-cols-12')}>
            {renderOverviewColumn('col-span-4')}
            {renderDetailedGroupsColumn('col-span-8', true)}
          </div>
        </div>

        {/* Bottom Bar: View All Category Products */}
        <div className="shrink-0 mt-3 border-t border-gray-100 pt-3 flex items-center justify-between text-xs text-gray-500">
          <span>
            {activeContentCategory.handle === 'all'
              ? 'Browsing complete ATEEVRA product catalog'
              : `Explore all items in ${activeContentCategory.name}`}
          </span>
          <Link
            href={activeContentCategory.href}
            onClick={() => onClose(false)}
            className="font-semibold text-brand-900 hover:text-brand-950 flex items-center gap-1"
          >
            {activeContentCategory.handle === 'all'
              ? 'View All Products'
              : `View All ${activeContentCategory.name} Catalog`}
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </div>
  );
};
MegaMenu.displayName = 'MegaMenu';
