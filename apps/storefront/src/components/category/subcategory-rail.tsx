import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Container } from '../ui/container';
import { Heading } from '../ui/typography';
import { cn } from '../../lib/utils';
import { NAVIGATION_CATEGORIES } from '../../data/navigation';

export interface SubcategoryItem {
  label: string;
  href: string;
  imageUrl: string;
}

export interface SubcategoryRailProps {
  categoryHandle: string;
  categoryTitle?: string;
  items?: SubcategoryItem[];
}

const SUBCATEGORY_MAP: Record<string, SubcategoryItem[]> = {
  women: [
    {
      label: 'Kurta Sets',
      href: '/category/women?sub=kurta-sets',
      imageUrl: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=400&q=80',
    },
    {
      label: 'Sarees',
      href: '/category/women?sub=sarees',
      imageUrl: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=400&q=80',
    },
    {
      label: 'Western Tops',
      href: '/category/women?sub=tops',
      imageUrl: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=400&q=80',
    },
    {
      label: 'Dresses',
      href: '/category/women?sub=dresses',
      imageUrl: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=400&q=80',
    },
    {
      label: 'Lehengas',
      href: '/category/women?sub=lehengas',
      imageUrl: 'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=400&q=80',
    },
    {
      label: 'Anarkali Suits',
      href: '/category/women?sub=anarkali',
      imageUrl: 'https://images.unsplash.com/photo-1518049362265-d5b2a6467637?auto=format&fit=crop&w=400&q=80',
    },
    {
      label: 'Co-ord Sets',
      href: '/category/women?sub=coords',
      imageUrl: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=400&q=80',
    },
  ],
  men: [
    {
      label: 'Casual Shirts',
      href: '/category/men?sub=casual-shirts',
      imageUrl: 'https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?auto=format&fit=crop&w=400&q=80',
    },
    {
      label: 'Formal Shirts',
      href: '/category/men?sub=formal-shirts',
      imageUrl: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=400&q=80',
    },
    {
      label: 'Oversized Tees',
      href: '/category/men?sub=tshirts',
      imageUrl: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=400&q=80',
    },
    {
      label: 'Kurta Pyjama',
      href: '/category/men?sub=kurtas',
      imageUrl: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=400&q=80',
    },
    {
      label: 'Jeans & Denim',
      href: '/category/men?sub=jeans',
      imageUrl: 'https://images.unsplash.com/photo-1542272604-780c96856592?auto=format&fit=crop&w=400&q=80',
    },
    {
      label: 'Cargo Pants',
      href: '/category/men?sub=cargos',
      imageUrl: 'https://images.unsplash.com/photo-1517445312882-bc9910d016b7?auto=format&fit=crop&w=400&q=80',
    },
  ],
  'curve-plus': [
    {
      label: 'Plus Kurtis',
      href: '/category/curve-plus?sub=kurtis',
      imageUrl: 'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?auto=format&fit=crop&w=400&q=80',
    },
    {
      label: 'Wrap Dresses',
      href: '/category/curve-plus?sub=dresses',
      imageUrl: 'https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=400&q=80',
    },
    {
      label: 'Flowy Tunics',
      href: '/category/curve-plus?sub=tunics',
      imageUrl: 'https://images.unsplash.com/photo-1525507119028-ed4c629a60a3?auto=format&fit=crop&w=400&q=80',
    },
    {
      label: 'Stretch Jeans',
      href: '/category/curve-plus?sub=jeans',
      imageUrl: 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=400&q=80',
    },
    {
      label: 'Palazzo Pants',
      href: '/category/curve-plus?sub=palazzos',
      imageUrl: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=400&q=80',
    },
  ],
  kids: [
    {
      label: 'Boys Topwear',
      href: '/category/kids?sub=boys-topwear',
      imageUrl: 'https://images.unsplash.com/photo-1503919545889-aef636e10ad4?auto=format&fit=crop&w=400&q=80',
    },
    {
      label: 'Girls Dresses',
      href: '/category/kids?sub=girls-dresses',
      imageUrl: 'https://images.unsplash.com/photo-1518831959646-742c3a14ebf7?auto=format&fit=crop&w=400&q=80',
    },
    {
      label: 'Festive Sets',
      href: '/category/kids?sub=festive',
      imageUrl: 'https://images.unsplash.com/photo-1471286174890-9c112ffca56a?auto=format&fit=crop&w=400&q=80',
    },
    {
      label: 'Infants & Toddlers',
      href: '/category/kids?sub=infants',
      imageUrl: 'https://images.unsplash.com/photo-1519689680058-324335c77eba?auto=format&fit=crop&w=400&q=80',
    },
  ],
  'home-living': [
    {
      label: 'Bed Linen',
      href: '/category/home-living?sub=bed-linen',
      imageUrl: 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=400&q=80',
    },
    {
      label: 'Cushions & Throws',
      href: '/category/home-living?sub=cushions',
      imageUrl: 'https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&w=400&q=80',
    },
    {
      label: 'Curtains & Drapes',
      href: '/category/home-living?sub=curtains',
      imageUrl: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=400&q=80',
    },
  ],
  beauty: [
    {
      label: 'Lipsticks',
      href: '/category/beauty?sub=lips',
      imageUrl: 'https://images.unsplash.com/photo-1586495777744-4413f21062fa?auto=format&fit=crop&w=400&q=80',
    },
    {
      label: 'Skincare Serums',
      href: '/category/beauty?sub=serums',
      imageUrl: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=400&q=80',
    },
    {
      label: 'Eye Makeup',
      href: '/category/beauty?sub=eyes',
      imageUrl: 'https://images.unsplash.com/photo-1512496015851-a90fb38ba796?auto=format&fit=crop&w=400&q=80',
    },
  ],
  sale: [
    {
      label: 'Under ₹499 Store',
      href: '/sale?price=under-499',
      imageUrl: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=400&q=80',
    },
    {
      label: 'Under ₹999 Store',
      href: '/sale?price=under-999',
      imageUrl: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=400&q=80',
    },
    {
      label: 'Flat 50% Off',
      href: '/sale?discount=50',
      imageUrl: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=400&q=80',
    },
    {
      label: 'Clearance',
      href: '/sale?discount=70',
      imageUrl: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=400&q=80',
    },
  ],
};

export const SubcategoryRail: React.FC<SubcategoryRailProps> = ({
  categoryHandle,
  categoryTitle = 'Shop by Category',
  items,
}) => {
  const activeItems = items || SUBCATEGORY_MAP[categoryHandle] || SUBCATEGORY_MAP.women;

  if (!activeItems || activeItems.length === 0) {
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

        {/* Circular Subcategory Avatars (Enlarged w-24 to w-32 matching P04) */}
        <div className="flex items-center gap-4 sm:gap-6 lg:gap-8 overflow-x-auto no-scrollbar snap-x snap-mandatory py-2 px-1 justify-start">
          {activeItems.map((sub, idx) => (
            <Link
              key={sub.label || idx}
              href={sub.href}
              className="group flex flex-col items-center flex-shrink-0 cursor-pointer snap-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-900 rounded-full"
            >
              {/* Circular Avatar Frame */}
              <div className="relative w-24 h-24 sm:w-28 sm:h-28 md:w-32 md:h-32 aspect-square rounded-full overflow-hidden bg-gray-100 border-2 border-brand-100 shadow-xs group-hover:border-brand-900 transition-all duration-300">
                <Image
                  src={sub.imageUrl}
                  alt={sub.label}
                  fill
                  sizes="(max-width: 640px) 96px, (max-width: 768px) 112px, 128px"
                  className="object-cover object-top transition-transform duration-300 group-hover:scale-105"
                />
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
