import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { CmsCategoryTilesSection } from '@ecom/types';
import { Container } from '../ui/container';
import { Heading, Text } from '../ui/typography';
import { getStrapiMediaUrl } from '../../lib/strapi-client';
import { Sparkles } from 'lucide-react';

export interface CategoryTilesSectionProps {
  section: CmsCategoryTilesSection;
}

export const CategoryTilesSection: React.FC<CategoryTilesSectionProps> = ({ section }) => {
  const items = Array.isArray(section.items) ? section.items : [];
  const layout = section.layout || 'circular_rail';

  if (items.length === 0) {
    return null;
  }

  const shouldShowTitle = section.showTitle !== false && !section.hideTitle;
  const shouldShowSubtitle = section.showSubtitle === true && !section.hideSubtitle;
  const hasHeader = (shouldShowTitle && Boolean(section.title)) || (shouldShowSubtitle && Boolean(section.subtitle));

  const isCircular = layout === 'circular_rail' || layout === 'carousel';

  return (
    <section className="w-full py-5 sm:py-7 lg:py-8 bg-white border-b border-gray-100">
      <Container size="xl">
        {hasHeader && (
          <div className="mb-3 sm:mb-5 text-left">
            {shouldShowTitle && (
              <Heading level={2} size="lg" className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
                {section.title || 'Explore by Category'}
              </Heading>
            )}
            {shouldShowSubtitle && section.subtitle && (
              <Text className="mt-1 text-xs sm:text-sm text-gray-500">{section.subtitle}</Text>
            )}
          </div>
        )}

        {isCircular ? (
          /* Circular Category Rail: left-aligned, bigger circular avatars, horizontal snap-scroll */
          <div className="flex items-center gap-4 sm:gap-6 lg:gap-8 overflow-x-auto no-scrollbar snap-x snap-mandatory py-2 px-1 justify-start">
            {items.map((cat, idx) => {
              const imgUrl = getStrapiMediaUrl(cat.image?.url);

              return (
                <Link
                  key={cat.categoryHandle || idx}
                  href={cat.link || `/category/${cat.categoryHandle}`}
                  className="group flex flex-col items-center shrink-0 snap-start text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded-full"
                >
                  <div className="relative aspect-square w-24 h-24 sm:w-28 sm:h-28 md:w-32 md:h-32 rounded-full border-2 border-brand-100 bg-gray-50 overflow-hidden shadow-xs transition-all duration-200 group-hover:border-brand-600 group-hover:scale-105 flex items-center justify-center">
                    {imgUrl ? (
                      <Image
                        src={imgUrl}
                        alt={cat.title}
                        fill
                        sizes="(max-width: 640px) 30vw, (max-width: 1024px) 20vw, 15vw"
                        className="object-cover object-center transition-transform duration-300 group-hover:scale-110"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-brand-50/50 text-brand-700">
                        <Sparkles className="h-7 w-7 sm:h-9 sm:w-9 group-hover:scale-110 transition-transform" />
                      </div>
                    )}
                  </div>
                  <span className="mt-2 text-xs sm:text-sm font-bold text-gray-800 group-hover:text-brand-900 transition-colors line-clamp-1 max-w-[100px] sm:max-w-[120px]">
                    {cat.title}
                  </span>
                </Link>
              );
            })}
          </div>
        ) : (
          /* Standard Grid fallback */
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2.5 sm:gap-3.5">
            {items.map((cat, idx) => {
              const imgUrl = getStrapiMediaUrl(cat.image?.url);

              return (
                <Link
                  key={cat.categoryHandle || idx}
                  href={cat.link || `/category/${cat.categoryHandle}`}
                  className="group relative flex flex-col items-center overflow-hidden rounded-xl border border-gray-200 bg-white p-2.5 text-center transition-all hover:border-brand-300 hover:shadow-md"
                >
                  <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-gray-100 mb-2 flex items-center justify-center text-gray-400">
                    {imgUrl ? (
                      <Image
                        src={imgUrl}
                        alt={cat.title}
                        fill
                        sizes="(max-width: 640px) 33vw, (max-width: 1024px) 25vw, 12vw"
                        className="object-cover object-center transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <Sparkles className="h-6 w-6 text-brand-400 group-hover:scale-110 transition-transform" />
                    )}
                  </div>
                  <span className="text-[11px] sm:text-xs font-bold text-gray-800 group-hover:text-brand-600 transition-colors line-clamp-1">
                    {cat.title}
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </Container>
    </section>
  );
};

CategoryTilesSection.displayName = 'CategoryTilesSection';
