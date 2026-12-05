import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Sparkles } from 'lucide-react';
import { Container } from '../ui/container';
import { Heading } from '../ui/typography';

export interface SubcategoryItem {
  label: string;
  href: string;
  imageUrl?: string;
}

export interface SubcategoryRailProps {
  categoryHandle: string;
  categoryTitle?: string;
  items?: SubcategoryItem[];
}

export const SubcategoryRail: React.FC<SubcategoryRailProps> = ({
  categoryTitle = 'Shop by Category',
  items,
}) => {
  if (!items || items.length === 0) {
    return null;
  }

  return (
    <section className="w-full py-5 sm:py-6 bg-white border-b border-gray-100">
      <Container size="xl">
        {/* Left-Aligned Header */}
        <div className="mb-3 sm:mb-4 text-left">
          <Heading level={2} size="md" className="text-lg sm:text-xl font-bold text-gray-900 tracking-tight">
            {categoryTitle}
          </Heading>
        </div>

        {/* Circular Subcategory Avatars */}
        <div className="flex items-center gap-4 sm:gap-6 lg:gap-8 overflow-x-auto no-scrollbar snap-x snap-mandatory py-2 px-1 justify-start">
          {items.map((sub, idx) => (
            <Link
              key={sub.label || idx}
              href={sub.href}
              className="group flex flex-col items-center flex-shrink-0 cursor-pointer snap-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-900 rounded-full"
            >
              {/* Circular Avatar Frame */}
              <div className="relative w-24 h-24 sm:w-28 sm:h-28 md:w-32 md:h-32 aspect-square rounded-full overflow-hidden bg-brand-50/60 border-2 border-brand-100 shadow-xs group-hover:border-brand-900 transition-all duration-300 flex items-center justify-center">
                {sub.imageUrl ? (
                  <Image
                    src={sub.imageUrl}
                    alt={sub.label}
                    fill
                    sizes="(max-width: 640px) 96px, (max-width: 768px) 112px, 128px"
                    className="object-cover object-top transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <Sparkles className="h-7 w-7 text-brand-700 transition-transform duration-300 group-hover:scale-110" />
                )}
              </div>

              {/* Subcategory Label */}
              <span className="mt-2 text-center text-xs sm:text-sm font-bold text-gray-900 group-hover:text-brand-900 transition-colors line-clamp-1 max-w-[128px]">
                {sub.label}
              </span>
            </Link>
          ))}
        </div>
      </Container>
    </section>
  );
};
