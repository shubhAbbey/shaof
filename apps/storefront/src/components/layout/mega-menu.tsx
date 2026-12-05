'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { NavCategory, NavLinkItem } from '../../types/navigation';
import { Badge } from '../ui/badge';
import { ArrowRight, Sparkles, Flame, LayoutGrid, ChevronRight } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface MegaMenuProps {
  category: NavCategory;
  allCategories?: NavCategory[];
  isOpen: boolean;
  onClose: (restoreFocus?: boolean | React.MouseEvent) => void;
  arrowOffset?: number;
}

const SUBCATEGORY_THUMBNAILS: Record<string, string> = {
  // Women
  '/category/women-kurta-sets': 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=240&q=80',
  '/category/women-sarees': 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=240&q=80',
  '/category/women-lehengas': 'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=240&q=80',
  '/category/women-anarkali': 'https://images.unsplash.com/photo-1609357605129-26f69add5d6e?auto=format&fit=crop&w=240&q=80',
  '/category/women-ethnic-bottoms': 'https://images.unsplash.com/photo-1518049362265-d5b2a6467637?auto=format&fit=crop&w=240&q=80',
  '/category/women-ethnic-dresses': 'https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=240&q=80',
  '/category/women-dupattas': 'https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=240&q=80',
  '/category/women-dresses': 'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?auto=format&fit=crop&w=240&q=80',
  '/category/women-tops': 'https://images.unsplash.com/photo-1551163943-3f6a855d1153?auto=format&fit=crop&w=240&q=80',
  '/category/women-shirts': 'https://images.unsplash.com/photo-1525507119028-ed4c629a60a3?auto=format&fit=crop&w=240&q=80',
  '/category/women-jeans': 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=240&q=80',
  '/category/women-trousers': 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=240&q=80',
  '/category/women-coords': 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=240&q=80',
  '/category/women-jackets': 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=240&q=80',
  '/category/women-skirts': 'https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=240&q=80',
  '/category/women-wedding': 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=240&q=80',
  '/category/women-party': 'https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=240&q=80',
  '/category/women-party-wear': 'https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=240&q=80',
  '/category/women-handblock': 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=240&q=80',
  '/category/women-gowns': 'https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=240&q=80',
  '/category/women-indo-western': 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=240&q=80',
  '/category/women-silk': 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=240&q=80',
  '/category/women-heels': 'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?auto=format&fit=crop&w=240&q=80',
  '/category/women-juttis': 'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?auto=format&fit=crop&w=240&q=80',
  '/category/women-handbags': 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=240&q=80',
  '/category/women-jewellery': 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=240&q=80',
  '/category/women-accessories': 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=240&q=80',
  // Men
  '/category/men-casual-shirts': 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=240&q=80',
  '/category/men-formal-shirts': 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=240&q=80',
  '/category/men-oversized-tshirts': 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=240&q=80',
  '/category/men-polo-tshirts': 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=240&q=80',
  '/category/men-jackets': 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=240&q=80',
  '/category/men-jeans': 'https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=240&q=80',
  '/category/men-chinos': 'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=240&q=80',
  '/category/men-cargos': 'https://images.unsplash.com/photo-1517445312882-bc9910d016b7?auto=format&fit=crop&w=240&q=80',
  '/category/men-joggers': 'https://images.unsplash.com/photo-1517445312882-bc9910d016b7?auto=format&fit=crop&w=240&q=80',
  '/category/men-kurtas': 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=240&q=80',
  '/category/men-nehru-jackets': 'https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?auto=format&fit=crop&w=240&q=80',
  '/category/men-sneakers': 'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=240&q=80',
  '/category/men-watches': 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=240&q=80',
  // Curve + Plus
  '/category/plus-kurtis': 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=240&q=80',
  '/category/plus-wrap-dresses': 'https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?auto=format&fit=crop&w=240&q=80',
  '/category/plus-jeans': 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=240&q=80',
  '/category/plus-tunics': 'https://images.unsplash.com/photo-1525507119028-ed4c629a60a3?auto=format&fit=crop&w=240&q=80',
  // Kids
  '/category/kids-boys-tshirts': 'https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?auto=format&fit=crop&w=240&q=80',
  '/category/kids-girls-dresses': 'https://images.unsplash.com/photo-1518831959646-742c3a14ebf7?auto=format&fit=crop&w=240&q=80',
  '/category/kids-infants-rompers': 'https://images.unsplash.com/photo-1522771930-78848d9293e8?auto=format&fit=crop&w=240&q=80',
  '/category/kids-boys-kurtas': 'https://images.unsplash.com/photo-1503919545889-aef636e10ad4?auto=format&fit=crop&w=240&q=80',
  // Home & Living
  '/category/home-bedsheets': 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=240&q=80',
  '/category/home-curtains': 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=240&q=80',
  '/category/home-candles': 'https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&w=240&q=80',
  // Beauty
  '/category/beauty-lips': 'https://images.unsplash.com/photo-1586495777744-4413f21062fa?auto=format&fit=crop&w=240&q=80',
  '/category/beauty-serums': 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=240&q=80',
  // Top-level categories fallback
  '/category/women': 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=240&q=80',
  '/category/men': 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=240&q=80',
  '/category/curve-plus': 'https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?auto=format&fit=crop&w=240&q=80',
  '/category/kids': 'https://images.unsplash.com/photo-1518831959646-742c3a14ebf7?auto=format&fit=crop&w=240&q=80',
  '/category/home-living': 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=240&q=80',
  '/category/beauty': 'https://images.unsplash.com/photo-1586495777744-4413f21062fa?auto=format&fit=crop&w=240&q=80',
  // Collections & All-Store Highlights
  '/collections/summer-meadow': 'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?auto=format&fit=crop&w=240&q=80',
  '/collections/festive-glam': 'https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=240&q=80',
  '/collections/men-linen': 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=240&q=80',
  '/collections/curve-curated': 'https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?auto=format&fit=crop&w=240&q=80',
  '/sale': 'https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=240&q=80',
  '/products': 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=240&q=80',
};

const KEYWORD_THUMBNAILS: Array<[RegExp, string]> = [
  [/kurta|kurti/i, 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=240&q=80'],
  [/saree/i, 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=240&q=80'],
  [/lehenga|dupatta/i, 'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=240&q=80'],
  [/anarkali|gown/i, 'https://images.unsplash.com/photo-1609357605129-26f69add5d6e?auto=format&fit=crop&w=240&q=80'],
  [/palazzo|ethnic pant|bottom/i, 'https://images.unsplash.com/photo-1518049362265-d5b2a6467637?auto=format&fit=crop&w=240&q=80'],
  [/co-ord|coord/i, 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=240&q=80'],
  [/jacket|shrug|blazer/i, 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=240&q=80'],
  [/silk/i, 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=240&q=80'],
  [/party|sparkle/i, 'https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=240&q=80'],
  [/handblock|print/i, 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=240&q=80'],
  [/wedding/i, 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=240&q=80'],
  [/dress|jumpsuit|frock/i, 'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?auto=format&fit=crop&w=240&q=80'],
  [/top|tunic/i, 'https://images.unsplash.com/photo-1551163943-3f6a855d1153?auto=format&fit=crop&w=240&q=80'],
  [/shirt|polo|tee|t-shirt/i, 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=240&q=80'],
  [/jean|denim|trouser|chino|cargo|jogger|short/i, 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=240&q=80'],
  [/shoe|sneaker|heel|jutti|loafer|sandal/i, 'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=240&q=80'],
  [/bag|clutch|wallet/i, 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=240&q=80'],
  [/jewel/i, 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=240&q=80'],
  [/watch|sunglass/i, 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=240&q=80'],
  [/under|off|discount|deal|sale|clearance/i, 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=240&q=80'],
  [/boy|girl|kid|infant|romper/i, 'https://images.unsplash.com/photo-1518831959646-742c3a14ebf7?auto=format&fit=crop&w=240&q=80'],
  [/bed|quilt|cushion|curtain|candle|decor|home/i, 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=240&q=80'],
  [/lip|serum|beauty|makeup/i, 'https://images.unsplash.com/photo-1512496015851-a90fb38ba796?auto=format&fit=crop&w=240&q=80'],
  [/arrival|festive|meadow/i, 'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?auto=format&fit=crop&w=240&q=80'],
  [/linen|cotton/i, 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=240&q=80'],
  [/curve|confident|fit/i, 'https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?auto=format&fit=crop&w=240&q=80'],
];

const TRENDING_EDITS = [
  {
    title: 'Party Wear',
    href: '/collections/festive-glam',
    image: 'https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=240&q=80',
  },
  {
    title: 'Office Wear',
    href: '/collections/capsule',
    image: 'https://images.unsplash.com/photo-1551163943-3f6a855d1153?auto=format&fit=crop&w=240&q=80',
  },
  {
    title: 'Festive Wear',
    href: '/collections/festive-edit',
    image: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=240&q=80',
  },
  {
    title: 'Casual Wear',
    href: '/collections/men-linen',
    image: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=240&q=80',
  },
  {
    title: 'Summer Edit',
    href: '/collections/summer-meadow',
    image: 'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?auto=format&fit=crop&w=240&q=80',
  },
  {
    title: 'Sale Picks',
    href: '/sale',
    image: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=240&q=80',
  },
];

function getThumbnailForItem(href: string, label = '', categoryHandle?: string): string {
  const cleanHref = href.split('?')[0];
  if (SUBCATEGORY_THUMBNAILS[href]) return SUBCATEGORY_THUMBNAILS[href];
  if (SUBCATEGORY_THUMBNAILS[cleanHref]) return SUBCATEGORY_THUMBNAILS[cleanHref];

  for (const [pattern, url] of KEYWORD_THUMBNAILS) {
    if (pattern.test(label) || pattern.test(href)) return url;
  }

  if (href.includes('women')) return SUBCATEGORY_THUMBNAILS['/category/women'];
  if (href.includes('men')) return SUBCATEGORY_THUMBNAILS['/category/men'];
  if (href.includes('plus')) return SUBCATEGORY_THUMBNAILS['/category/curve-plus'];
  if (href.includes('kids')) return SUBCATEGORY_THUMBNAILS['/category/kids'];
  if (href.includes('home')) return SUBCATEGORY_THUMBNAILS['/category/home-living'];
  if (href.includes('beauty')) return SUBCATEGORY_THUMBNAILS['/category/beauty'];
  if (categoryHandle && SUBCATEGORY_THUMBNAILS[`/category/${categoryHandle}`]) {
    return SUBCATEGORY_THUMBNAILS[`/category/${categoryHandle}`];
  }
  return SUBCATEGORY_THUMBNAILS['/category/women'];
}

export function renderMegaMenuCircularTile(
  item: NavLinkItem,
  idx: number,
  catHandle: string,
  onSelect: () => void,
  sizeClass = 'h-16 w-16'
) {
  return (
    <Link
      key={item.href + item.label + idx}
      href={item.href}
      onClick={onSelect}
      className="group relative flex flex-col items-center text-center gap-1.5"
    >
      <div
        className={cn(
          'relative rounded-full overflow-hidden border border-gray-200 bg-gray-50 transition-all group-hover:border-brand-900 group-hover:ring-2 group-hover:ring-brand-900/20',
          sizeClass
        )}
      >
        <Image
          src={getThumbnailForItem(item.href, item.label, catHandle)}
          alt={item.label}
          fill
          sizes="72px"
          className="object-cover object-center group-hover:scale-105 transition-transform duration-200"
        />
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
            <div className="relative h-14 w-12 sm:h-16 sm:w-14 rounded-lg overflow-hidden shrink-0 border border-gray-200 bg-white">
              <Image
                src={feat.image || getThumbnailForItem(feat.href, feat.title, activeCategory.handle)}
                alt={feat.title}
                fill
                sizes="56px"
                className="object-cover object-center group-hover:scale-105 transition-transform"
              />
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

/** Shared Trending Now visual cards strip used inside desktop MegaMenu and mobile Categories sheet. */
export const MegaMenuTrendingSection: React.FC<{
  onSelect: () => void;
  compact?: boolean;
}> = ({ onSelect, compact = false }) => (
  <div className="border-t border-gray-200 pt-4 pb-2">
    <div className="flex items-center justify-between mb-3">
      <h4 className="text-xs font-bold uppercase tracking-wider text-gray-900 flex items-center gap-1.5">
        <Flame className="h-3.5 w-3.5 text-brand-900" />
        <span>Trending Now</span>
      </h4>
      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-brand-900">
        <Sparkles className="h-3 w-3" />
        Curated Edits
      </span>
    </div>
    <div className={cn('grid gap-2.5', compact ? 'grid-cols-3 sm:grid-cols-6' : 'grid-cols-6')}>
      {TRENDING_EDITS.map((edit) => (
        <Link
          key={edit.title}
          href={edit.href}
          onClick={onSelect}
          className="group flex flex-col items-center text-center gap-1.5"
        >
          <div className="relative w-full aspect-[4/5] rounded-lg overflow-hidden border border-gray-200 bg-gray-50 group-hover:border-brand-900/50 transition-colors">
            <Image
              src={edit.image}
              alt={edit.title}
              fill
              sizes="110px"
              className="object-cover object-center group-hover:scale-105 transition-transform duration-300"
            />
          </div>
          <span className="text-[11px] font-medium text-gray-700 group-hover:text-brand-900">
            {edit.title}
          </span>
        </Link>
      ))}
    </div>
  </div>
);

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
