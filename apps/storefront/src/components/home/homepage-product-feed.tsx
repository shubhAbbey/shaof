'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import type { StorefrontProduct } from '../../lib/commerce';
import { Container } from '../ui/container';
import { Heading } from '../ui/typography';
import { Button } from '../ui/button';
import { ProductCard } from '../sections/product-card';
import { ProductEmptyState } from '../sections/section-skeletons';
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

export const HomepageProductFeed: React.FC<HomepageProductFeedProps> = ({
  initialProducts,
  initialTotalCount,
  initialHasMore,
  initialNextOffset = 24,
  title = 'Explore All Collections & Styles',
}) => {
  const [products, setProducts] = useState<StorefrontProduct[]>(initialProducts);
  const [hasMore, setHasMore] = useState<boolean>(initialHasMore);
  const [nextOffset, setNextOffset] = useState<number | undefined>(initialNextOffset);
  const [totalCount, setTotalCount] = useState<number>(initialTotalCount);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const observerTargetRef = useRef<HTMLDivElement>(null);
  const isLoadingMoreRef = useRef<boolean>(false);

  const hasLiveProducts = Boolean(products && products.length > 0);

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
    if (!sentinel || !hasMore || !hasLiveProducts) return;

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
  }, [hasMore, hasLiveProducts, handleLoadMore]);

  return (
    <section className="w-full py-6 sm:py-10 bg-gradient-to-b from-gray-50/50 to-white border-t border-gray-100">
      <Container size="xl">
        {/* Feed Header */}
        <div className="mb-4 sm:mb-6 text-center">
          <div className="inline-flex items-center justify-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-900 bg-brand-50 px-3 py-1 rounded-full mb-1.5 border border-brand-100">
            <Sparkles className="h-3.5 w-3.5" />
            <span>MORE TO LOVE</span>
          </div>
          <Heading level={2} size="xl" className="text-xl sm:text-2xl lg:text-3xl font-black text-gray-900 tracking-tight">
            {title}
          </Heading>
        </div>

        {/* Live Authoritative Catalog or Controlled Empty State */}
        {hasLiveProducts ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-3.5">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <ProductEmptyState
            title="Catalog Currently Unavailable"
            message="Explore our categories above or check back shortly for curated styles."
          />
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

        {/* Load More Button when more products exist */}
        {hasMore && hasLiveProducts && !loadError && (
          <div className="hidden md:flex flex-col items-center justify-center mt-6 sm:mt-8">
            <Button
              variant="outline"
              size="sm"
              onClick={handleLoadMore}
              isLoading={isLoadingMore}
              className="min-w-[200px] font-bold text-gray-800 border-gray-300 hover:border-brand-900 hover:text-brand-900 shadow-xs"
            >
              {isLoadingMore ? 'Loading More...' : 'View More Styles'}
            </Button>
          </div>
        )}

        {hasMore && hasLiveProducts && (
          <div ref={observerTargetRef} className="h-6 w-full" aria-hidden="true" />
        )}
      </Container>
    </section>
  );
};

HomepageProductFeed.displayName = 'HomepageProductFeed';
