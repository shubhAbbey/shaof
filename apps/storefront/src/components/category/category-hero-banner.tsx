import React from 'react';
import Image from 'next/image';
import { Container } from '../ui/container';
import { cn } from '../../lib/utils';

export interface CategoryHeroBannerProps {
  title: string;
  categoryHandle: string;
  description?: string;
  imageUrl?: string;
  itemCount?: number;
}

const CATEGORY_BANNER_MAP: Record<string, string> = {
  women: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1600&q=85',
  men: 'https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?auto=format&fit=crop&w=1600&q=85',
  'curve-plus': 'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?auto=format&fit=crop&w=1600&q=85',
  kids: 'https://images.unsplash.com/photo-1503919545889-aef636e10ad4?auto=format&fit=crop&w=1600&q=85',
  'home-living': 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1600&q=85',
  beauty: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=1600&q=85',
  sale: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1600&q=85',
};

export const CategoryHeroBanner: React.FC<CategoryHeroBannerProps> = ({
  title,
  categoryHandle,
  description,
  imageUrl,
  itemCount,
}) => {
  const activeImage =
    imageUrl ||
    CATEGORY_BANNER_MAP[categoryHandle] ||
    CATEGORY_BANNER_MAP.women;

  return (
    <div className="relative w-full h-44 sm:h-56 md:h-64 lg:h-72 overflow-hidden bg-gray-900 border-b border-gray-200">
      {/* Background Lifestyle Image */}
      <Image
        src={activeImage}
        alt={title}
        fill
        priority
        sizes="100vw"
        className="object-cover object-center brightness-[0.78] transition-transform duration-700 hover:scale-102"
      />

      {/* Subtle Gradient Scrim for Flawless Text Readability */}
      <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/45 to-transparent" />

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
