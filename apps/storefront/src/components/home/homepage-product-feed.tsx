'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { StorefrontProduct } from '../../lib/commerce';
import { Container } from '../ui/container';
import { Heading, Text } from '../ui/typography';
import { Button } from '../ui/button';
import { ProductCard } from '../sections/product-card';
import { Sparkles, RefreshCw } from 'lucide-react';
import { fetchWithTimeout } from '../../lib/async-fetch';

export interface HomepageProductFeedProps {
  initialProducts: StorefrontProduct[];
  initialTotalCount: number;
  initialHasMore: boolean;
  initialNextOffset?: number;
  title?: string;
  subtitle?: string;
}

export interface CuratedExploreCard {
  id: string;
  title: string;
  category: string;
  imageUrl: string;
  href: string;
}

const DEFAULT_EXPLORE_STYLES: CuratedExploreCard[] = [
  {
    id: 'exp-1',
    title: 'Festive Silk Drapes',
    category: 'Sarees',
    imageUrl: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=600&q=80',
    href: '/category/women',
  },
  {
    id: 'exp-2',
    title: 'Handcrafted Kurti Sets',
    category: 'Ethnic Wear',
    imageUrl: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=600&q=80',
    href: '/category/women',
  },
  {
    id: 'exp-3',
    title: 'Contemporary Co-ords',
    category: 'Fusion',
    imageUrl: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=600&q=80',
    href: '/category/women',
  },
  {
    id: 'exp-4',
    title: 'Pleated Evening Tops',
    category: 'Western Tops',
    imageUrl: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=600&q=80',
    href: '/category/women',
  },
  {
    id: 'exp-5',
    title: 'Tiered Summer Dresses',
    category: 'Dresses',
    imageUrl: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=600&q=80',
    href: '/category/women',
  },
  {
    id: 'exp-6',
    title: 'Pure Linen Shirts',
    category: 'Men Collection',
    imageUrl: 'https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?auto=format&fit=crop&w=600&q=80',
    href: '/category/men',
  },
  {
    id: 'exp-7',
    title: 'Curve & Plus Elegance',
    category: 'Curve + Plus',
    imageUrl: 'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?auto=format&fit=crop&w=600&q=80',
    href: '/category/curve-plus',
  },
  {
    id: 'exp-8',
    title: 'Artisanal Dupatta Drops',
    category: 'Accessories',
    imageUrl: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=600&q=80',
    href: '/category/women',
  },
  {
    id: 'exp-9',
    title: 'Cuban Collar Casuals',
    category: 'Men Shirts',
    imageUrl: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=600&q=80',
    href: '/category/men',
  },
  {
    id: 'exp-10',
    title: 'Boho Silhouette Tunics',
    category: 'Fusion',
    imageUrl: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=600&q=80',
    href: '/category/women',
  },
  {
    id: 'exp-11',
    title: 'Velvet Evening Capsule',
    category: 'Festive',
    imageUrl: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=600&q=80',
    href: '/category/women',
  },
  {
    id: 'exp-12',
    title: 'Monochrome Tailoring',
    category: 'Contemporary',
    imageUrl: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=600&q=80',
    href: '/category/women',
  },
];

export const HomepageProductFeed: React.FC<HomepageProductFeedProps> = ({
  initialProducts,
  initialTotalCount,
  initialHasMore,
  initialNextOffset = 24,
  title = 'Explore All Collections & Styles',
  subtitle = 'Discover our complete catalog of handpicked ethnic, festive, western, and fusion fashion.',
}) => {
  const [products, setProducts] = useState<StorefrontProduct[]>(initialProducts);
  const [hasMore, setHasMore] = useState<boolean>(initialHasMore);
  const [nextOffset, setNextOffset] = useState<number | undefined>(initialNextOffset);
  const [totalCount, setTotalCount] = useState<number>(initialTotalCount);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const observerTargetRef = useRef<HTMLDivElement>(null);
  const isLoadingMoreRef = useRef<boolean>(false);

  // When live Medusa catalog has products with real images
  const hasMultipleProducts = products && products.length > 3;

  // Progressive batch loading handler
  const handleLoadMore = useCallback(async () => {
    if (isLoadingMoreRef.current || !hasMore || nextOffset === undefined) {
      return;
    }

    isLoadingMoreRef.current = true;
    setIsLoadingMore(true);
    setLoadError(null);

    try {
      const res = await fetchWithTimeout(`/api/products?limit=24&offset=${nextOffset}`);
      if (!res.ok) {
        throw new Error(`Failed to load more products: HTTP ${res.status}`);
      }

      const data = await res.json();
      const newItems: StorefrontProduct[] = data.products || [];

      setProducts((prev) => {
        const seenIds = new Set(prev.map((p) => p.id));
        const uniqueNew = newItems.filter((p) => !seenIds.has(p.id));
        return [...prev, ...uniqueNew];
      });

      setTotalCount(data.totalCount ?? totalCount);
      setHasMore(data.hasMore ?? false);
      setNextOffset(data.nextOffset);
    } catch (err: any) {
      console.error('Error in homepage bottom product feed pagination:', err);
      setLoadError(
        err?.message && err?.name === 'AsyncRequestError'
          ? err.message
          : 'Unable to load more styles. Please try again.'
      );
    } finally {
      isLoadingMoreRef.current = false;
      setIsLoadingMore(false);
    }
  }, [hasMore, nextOffset, totalCount]);

  // Mobile automatic infinite scroll trigger
  useEffect(() => {
    const sentinel = observerTargetRef.current;
    if (!sentinel || !hasMore || !hasMultipleProducts) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry.isIntersecting && !isLoadingMoreRef.current) {
          handleLoadMore();
        }
      },
      {
        rootMargin: '250px',
        threshold: 0.1,
      }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, hasMultipleProducts, handleLoadMore]);

  return (
    <section className="w-full py-6 sm:py-10 bg-gradient-to-b from-gray-50/50 to-white border-t border-gray-100">
      <Container size="xl">
        {/* Feed Header */}
        <div className="mb-4 sm:mb-6 text-center">
          <div className="inline-flex items-center justify-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-600 bg-brand-50 px-3 py-1 rounded-full mb-1.5 border border-brand-100">
            <Sparkles className="h-3.5 w-3.5" />
            <span>MORE TO LOVE</span>
          </div>
          <Heading level={2} size="xl" className="text-xl sm:text-2xl lg:text-3xl font-black text-gray-900 tracking-tight">
            {title}
          </Heading>
        </div>

        {/* Smaller Style & Collection Cards in both Desktop & Mobile */}
        {hasMultipleProducts ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-3.5">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-3.5">
            {DEFAULT_EXPLORE_STYLES.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                className="group relative flex flex-col justify-end overflow-hidden rounded-xl border border-gray-200/90 bg-gray-950 aspect-[3/4] shadow-xs hover:shadow-md transition-all duration-300 block"
              >
                <Image
                  src={item.imageUrl}
                  alt={item.title}
                  fill
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw"
                  className="object-cover object-center transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent pointer-events-none" />
                <div className="relative z-10 p-2 sm:p-2.5 w-full pointer-events-none">
                  <h3 className="text-xs sm:text-sm font-bold text-white tracking-tight leading-snug line-clamp-1 group-hover:text-rose-100 transition-colors">
                    {item.title}
                  </h3>
                </div>
              </Link>
            ))}
          </div>
        )}

        {/* Accessible pagination status announcement */}
        <div className="sr-only" role="status" aria-live="polite">
          {isLoadingMore ? 'Loading more curated styles...' : ''}
        </div>

        {/* Inline Retryable Error State for Pagination Failures */}
        {loadError && (
          <div
            role="alert"
            className="mt-6 flex flex-col items-center justify-center gap-2.5 rounded-xl border border-red-200 bg-red-50/70 p-4 text-center"
          >
            <p className="text-xs sm:text-sm font-medium text-red-900">{loadError}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={handleLoadMore}
              isLoading={isLoadingMore}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            >
              Try Again
            </Button>
          </div>
        )}

        {/* Load More Button when multiple products exist */}
        {hasMore && hasMultipleProducts && !loadError && (
          <div className="hidden md:flex flex-col items-center justify-center mt-6 sm:mt-8">
            <Button
              variant="outline"
              size="sm"
              onClick={handleLoadMore}
              isLoading={isLoadingMore}
              className="min-w-[200px] font-bold text-gray-800 border-gray-300 hover:border-brand-900 hover:text-brand-900 shadow-xs"
            >
              {isLoadingMore ? 'Loading More...' : `View More Styles`}
            </Button>
          </div>
        )}
      </Container>
    </section>
  );
};

HomepageProductFeed.displayName = 'HomepageProductFeed';
