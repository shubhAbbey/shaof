import React from 'react';
import Link from 'next/link';
import type { CmsBenefitStripSection, CmsValuePropItem } from '@ecom/types';
import { Container } from '../ui/container';
import { ShieldCheck, Truck, RefreshCw, CreditCard, Lock, Sparkles, CheckCircle2 } from 'lucide-react';

export interface BenefitStripSectionProps {
  section: CmsBenefitStripSection;
}

function getBenefitIcon(iconName?: string): React.ReactNode {
  const norm = (iconName || '').toLowerCase().trim();
  switch (norm) {
    case 'truck':
    case 'delivery':
    case 'shipping':
      return <Truck className="h-5 w-5 text-brand-700 shrink-0" />;
    case 'refresh':
    case 'rotate_ccw':
    case 'return':
    case 'returns':
      return <RefreshCw className="h-5 w-5 text-brand-700 shrink-0" />;
    case 'credit-card':
    case 'payment':
    case 'upi':
    case 'cod':
      return <CreditCard className="h-5 w-5 text-brand-700 shrink-0" />;
    case 'shield':
    case 'security':
    case 'authentic':
    case 'authenticity':
      return <ShieldCheck className="h-5 w-5 text-brand-700 shrink-0" />;
    case 'lock':
      return <Lock className="h-5 w-5 text-brand-700 shrink-0" />;
    case 'check':
      return <CheckCircle2 className="h-5 w-5 text-brand-700 shrink-0" />;
    default:
      return <Sparkles className="h-5 w-5 text-brand-700 shrink-0" />;
  }
}

export const BenefitStripSection: React.FC<BenefitStripSectionProps> = ({ section }) => {
  // Decision 4: If verified policy content is unavailable or unconfigured, keep the strip hidden
  const items: CmsValuePropItem[] = section.items || [];
  if (!items || items.length === 0) {
    return null;
  }

  const hideOnMobileClass = section.hideOnMobile ? 'hidden md:block' : 'block';
  const bgClass = section.backgroundColor || 'bg-gray-50/70 border-y border-gray-100';

  return (
    <aside
      aria-label={section.title || 'Store Benefits and Guarantees'}
      className={`w-full py-4 sm:py-5 ${bgClass} ${hideOnMobileClass}`}
    >
      <Container size="xl">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
          {items.map((item, idx) => {
            const content = (
              <div className="flex items-start gap-3 p-2 rounded-lg transition-colors hover:bg-white/80">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50 border border-brand-100 shrink-0 mt-0.5">
                  {getBenefitIcon(item.icon)}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-xs sm:text-sm font-bold text-gray-900 line-clamp-1 leading-snug">
                    {item.title}
                  </h3>
                  {item.subtitle && (
                    <p className="text-[11px] sm:text-xs text-gray-500 line-clamp-1 mt-0.5 leading-normal">
                      {item.subtitle}
                    </p>
                  )}
                </div>
              </div>
            );

            if (item.policyLink) {
              return (
                <Link
                  key={item.id || idx}
                  href={item.policyLink}
                  className="group block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded-lg"
                >
                  {content}
                </Link>
              );
            }

            return <div key={item.id || idx}>{content}</div>;
          })}
        </div>
      </Container>
    </aside>
  );
};

BenefitStripSection.displayName = 'BenefitStripSection';
