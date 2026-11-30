'use client';

import React from 'react';

export interface CategoryFilterTabsProps {
  categories: string[];
  activeCategory: string;
  onSelectCategory: (category: string) => void;
  className?: string;
}

export const CategoryFilterTabs: React.FC<CategoryFilterTabsProps> = ({
  categories,
  activeCategory,
  onSelectCategory,
  className = '',
}) => {
  if (!categories || categories.length <= 1) {
    return null;
  }

  return (
    <div
      role="tablist"
      aria-label="Filter products by category"
      className={`flex items-center gap-2 overflow-x-auto no-scrollbar py-1 snap-x ${className}`}
    >
      {categories.map((cat) => {
        const isActive = activeCategory === cat;
        return (
          <button
            key={cat}
            role="tab"
            type="button"
            aria-selected={isActive}
            aria-pressed={isActive}
            onClick={() => onSelectCategory(cat)}
            className={`shrink-0 snap-start rounded-full px-4 py-1.5 text-xs sm:text-sm font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
              isActive
                ? 'bg-brand-900 text-white shadow-xs'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200 hover:text-gray-900'
            }`}
          >
            {cat}
          </button>
        );
      })}
    </div>
  );
};

CategoryFilterTabs.displayName = 'CategoryFilterTabs';
