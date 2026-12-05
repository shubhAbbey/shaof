import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Container } from '../ui/container';
import { Heading } from '../ui/typography';

export interface CategoryCuratedItem {
  id: string;
  title: string;
  imageUrl?: string;
  href: string;
}

export interface CategoryCuratedRailProps {
  categoryHandle: string;
  title?: string;
  items?: CategoryCuratedItem[];
}

export const CategoryCuratedRail: React.FC<CategoryCuratedRailProps> = ({
  title = 'Curated Style Edits',
  items,
}) => {
  if (!items || items.length === 0) {
    return null;
  }

  return (
    <section className="w-full py-5 sm:py-6 bg-gray-50/60 border-b border-gray-100">
      <Container size="xl">
        {/* Left-Aligned Header */}
        <div className="mb-3 sm:mb-4 flex items-center justify-between">
          <Heading level={2} size="md" className="text-lg sm:text-xl font-bold text-gray-900 tracking-tight text-left">
            {title}
          </Heading>
        </div>

        {/* Smaller Cards Rail */}
        <div className="flex items-center gap-3 sm:gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory py-1 px-0.5 justify-start">
          {items.map((curated) => (
            <Link
              key={curated.id}
              href={curated.href}
              className="group relative w-[140px] sm:w-[170px] md:w-[190px] aspect-[4/5] rounded-lg overflow-hidden shrink-0 snap-start bg-gradient-to-br from-[#881337] via-brand-900 to-gray-950 shadow-xs hover:shadow-md transition-all duration-300 block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-900"
            >
              {curated.imageUrl && (
                <Image
                  src={curated.imageUrl}
                  alt={curated.title}
                  fill
                  sizes="(max-width: 640px) 140px, (max-width: 768px) 170px, 190px"
                  className="object-cover object-top transition-transform duration-500 group-hover:scale-105"
                />
              )}

              {/* Bottom Scrim for Title */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />

              {/* Title Overlay */}
              <div className="absolute bottom-2.5 left-2.5 right-2.5 text-left">
                <span className="text-xs sm:text-sm font-bold text-white group-hover:text-brand-200 transition-colors drop-shadow-sm line-clamp-2 block leading-tight">
                  {curated.title}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </Container>
    </section>
  );
};
