'use client';

import React from 'react';
import Link from 'next/link';
import { HelpCircle, ArrowUpRight } from 'lucide-react';
import { useStorefrontCms } from '../../context/storefront-cms-context';

export interface CmsSupportCardProps {
  compact?: boolean;
  className?: string;
}

/**
 * Displays approved Customer Support / Help links sourced dynamically from Strapi CMS navigation.
 * Renders nothing if no CMS support items exist (avoids hardcoded URLs or copy).
 */
export const CmsSupportCard: React.FC<CmsSupportCardProps> = ({ compact = false, className = '' }) => {
  const { footerNav } = useStorefrontCms();

  const supportColumn = footerNav.find(
    (col) =>
      col &&
      typeof col.title === 'string' &&
      /support|help|care/i.test(col.title) &&
      Array.isArray(col.items) &&
      col.items.length > 0
  );

  const supportItems = supportColumn?.items || [];

  if (supportItems.length === 0) {
    return null;
  }

  if (compact) {
    return (
      <div
        data-testid="cms-support-entry"
        className={`rounded-lg border border-gray-200 bg-gray-50/70 p-3 text-xs space-y-2 ${className}`}
      >
        <div className="flex items-center gap-1.5 font-bold text-gray-800">
          <HelpCircle className="h-3.5 w-3.5 text-semantic-primary shrink-0" />
          <span>{supportColumn?.title}</span>
        </div>
        <div className="flex flex-wrap gap-x-3 gap-y-1.5">
          {supportItems.map((item, idx) => (
            <Link
              key={`${item.href}-${idx}`}
              href={item.href}
              className="inline-flex items-center gap-0.5 font-semibold text-semantic-primary hover:underline"
            >
              <span>{item.label}</span>
              <ArrowUpRight className="h-3 w-3" />
            </Link>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="cms-support-entry"
      className={`rounded-lg border border-gray-200 bg-gray-50/80 p-4 text-left space-y-2.5 ${className}`}
    >
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-900">
        <HelpCircle className="h-4 w-4 text-semantic-primary shrink-0" />
        <span>{supportColumn?.title}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {supportItems.map((item, idx) => (
          <Link
            key={`${item.href}-${idx}`}
            href={item.href}
            className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:border-semantic-primary hover:text-semantic-primary transition-colors"
          >
            <span>{item.label}</span>
            <ArrowUpRight className="h-3 w-3" />
          </Link>
        ))}
      </div>
    </div>
  );
};
