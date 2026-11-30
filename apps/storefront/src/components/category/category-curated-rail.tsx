import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Container } from '../ui/container';
import { Heading } from '../ui/typography';
import { cn } from '../../lib/utils';
import { ArrowRight } from 'lucide-react';

export interface CategoryCuratedItem {
  id: string;
  title: string;
  imageUrl: string;
  href: string;
}

export interface CategoryCuratedRailProps {
  categoryHandle: string;
  title?: string;
  items?: CategoryCuratedItem[];
}

const CATEGORY_CURATED_MAP: Record<string, CategoryCuratedItem[]> = {
  women: [
    {
      id: 'curated-w1',
      title: 'Festive Silk Edit',
      imageUrl: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=500&q=80',
      href: '/collections/festive-glam',
    },
    {
      id: 'curated-w2',
      title: 'Handloom Heritage',
      imageUrl: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=500&q=80',
      href: '/collections/summer-meadow',
    },
    {
      id: 'curated-w3',
      title: 'Modern Silhouettes',
      imageUrl: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=500&q=80',
      href: '/category/women?sub=dresses',
    },
    {
      id: 'curated-w4',
      title: 'Pure Mulmul Cottons',
      imageUrl: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=500&q=80',
      href: '/category/women?sub=tops',
    },
  ],
  men: [
    {
      id: 'curated-m1',
      title: 'Minimalist Linens',
      imageUrl: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=500&q=80',
      href: '/collections/men-linen',
    },
    {
      id: 'curated-m2',
      title: 'Urban Streetwear',
      imageUrl: 'https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?auto=format&fit=crop&w=500&q=80',
      href: '/category/men?sub=casual-shirts',
    },
    {
      id: 'curated-m3',
      title: 'Artisanal Kurtas',
      imageUrl: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=500&q=80',
      href: '/category/men?sub=kurtas',
    },
  ],
  'curve-plus': [
    {
      id: 'curated-c1',
      title: 'Body Confident Fits',
      imageUrl: 'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?auto=format&fit=crop&w=500&q=80',
      href: '/collections/curve-curated',
    },
    {
      id: 'curated-c2',
      title: 'Everyday Elevated',
      imageUrl: 'https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=500&q=80',
      href: '/category/curve-plus?sub=dresses',
    },
  ],
  kids: [
    {
      id: 'curated-k1',
      title: 'Festive Celebrations',
      imageUrl: 'https://images.unsplash.com/photo-1503919545889-aef636e10ad4?auto=format&fit=crop&w=500&q=80',
      href: '/category/kids?sub=festive',
    },
    {
      id: 'curated-k2',
      title: 'Playground Cottons',
      imageUrl: 'https://images.unsplash.com/photo-1518831959646-742c3a14ebf7?auto=format&fit=crop&w=500&q=80',
      href: '/category/kids?sub=boys-topwear',
    },
  ],
  'home-living': [
    {
      id: 'curated-h1',
      title: 'Artisan Bedscapes',
      imageUrl: 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=500&q=80',
      href: '/category/home-living?sub=bed-linen',
    },
  ],
  beauty: [
    {
      id: 'curated-b1',
      title: 'Ayurvedic Radiance',
      imageUrl: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=500&q=80',
      href: '/category/beauty?sub=serums',
    },
  ],
  sale: [
    {
      id: 'curated-s1',
      title: 'Under ₹499 Store',
      imageUrl: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=500&q=80',
      href: '/sale?price=under-499',
    },
    {
      id: 'curated-s2',
      title: 'Flat 50% Off Flash',
      imageUrl: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=500&q=80',
      href: '/sale?discount=50',
    },
  ],
};

export const CategoryCuratedRail: React.FC<CategoryCuratedRailProps> = ({
  categoryHandle,
  title = 'Curated Style Edits',
  items,
}) => {
  const activeItems = items || CATEGORY_CURATED_MAP[categoryHandle] || CATEGORY_CURATED_MAP.women;

  if (!activeItems || activeItems.length === 0) {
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

        {/* Smaller Cards Rail (w-[140px] to w-[190px] matching P04 smaller card specifications) */}
        <div className="flex items-center gap-3 sm:gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory py-1 px-0.5 justify-start">
          {activeItems.map((curated) => (
            <Link
              key={curated.id}
              href={curated.href}
              className="group relative w-[140px] sm:w-[170px] md:w-[190px] aspect-[4/5] rounded-lg overflow-hidden shrink-0 snap-start bg-gray-200 shadow-xs hover:shadow-md transition-all duration-300 block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-900"
            >
              {/* Image */}
              <Image
                src={curated.imageUrl}
                alt={curated.title}
                fill
                sizes="(max-width: 640px) 140px, (max-width: 768px) 170px, 190px"
                className="object-cover object-top transition-transform duration-500 group-hover:scale-105"
              />

              {/* Bottom Scrim for Title */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />

              {/* Title Overlay (Bottom left, no sub-text) */}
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
