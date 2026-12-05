import React from 'react';
import Image from 'next/image';
import { Container } from '../ui/container';
import { cn } from '../../lib/utils';

export interface CategoryHeroBannerProps {
  title: string;
  categoryHandle?: string;
  description?: string;
  imageUrl?: string;
  itemCount?: number;
}

export const CategoryHeroBanner: React.FC<CategoryHeroBannerProps> = ({
  title,
  description,
  imageUrl,
  itemCount,
}) => {
  return (
    <div className="relative w-full h-44 sm:h-56 md:h-64 lg:h-72 overflow-hidden bg-gradient-to-br from-[#881337] via-brand-900 to-gray-950 border-b border-gray-200">
      {/* CMS/Category Banner Image when provided */}
      {imageUrl && (
        <Image
          src={imageUrl}
          alt={title}
          fill
          priority
          sizes="100vw"
          className="object-cover object-center brightness-[0.78] transition-transform duration-700 hover:scale-102"
        />
      )}

      {/* Subtle Gradient Scrim for Flawless Text Readability */}
      <div className="absolute inset-0 bg-gradient-to-r from-black/65 via-black/35 to-transparent" />

      {/* Content Container (Left-aligned, crisp typography) */}
      <Container size="xl" className="relative h-full flex flex-col justify-end pb-6 sm:pb-8 md:pb-10">
        <div className="max-w-xl text-left">
          <div className="inline-flex items-center gap-2 mb-2">
            <span className="bg-brand-900/90 backdrop-blur-xs text-white text-[10px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded shadow-xs">
              Ateevra Collection
            </span>
            {typeof itemCount === 'number' && itemCount > 0 && (
              <span className="text-white/80 text-xs font-medium">
                {itemCount} Styles Available
              </span>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-black text-white tracking-tight drop-shadow-sm">
            {title}
          </h1>
          {description && (
            <p className="mt-1.5 text-xs sm:text-sm text-white/90 line-clamp-2 max-w-lg font-medium drop-shadow-xs">
              {description}
            </p>
          )}
        </div>
      </Container>
    </div>
  );
};
