import React from 'react';
import type { Metadata } from 'next';
import { fetchPlpProducts } from '../../lib/commerce';
import { constructMetadata } from '../../lib/seo';
import { PlpView } from '../../components/plp';

export const revalidate = 60;

interface TrendsPageProps {
  searchParams?: {
    brands?: string;
    brand?: string;
    sizes?: string;
    size?: string;
    colors?: string;
    color?: string;
    price_min?: string;
    price_max?: string;
    in_stock?: string;
    sort?: 'relevance' | 'price_asc' | 'price_desc' | 'newest';
  };
}

export async function generateMetadata(): Promise<Metadata> {
  return constructMetadata({
    title: 'Trending Now | New Drops & Curated Styles',
    description:
      'Discover the latest trending styles, seasonal edits, and bestsellers at Ateevra with express delivery across India.',
    canonicalUrl: '/trends',
  });
}

/** Mobile & storefront Trending catalog view displaying the newest curated arrivals. */
export default async function TrendsPage({ searchParams = {} }: TrendsPageProps) {
  const brands = searchParams.brands
    ? searchParams.brands.split(',').filter(Boolean)
    : searchParams.brand
    ? [searchParams.brand]
    : [];
  const sizes = searchParams.sizes
    ? searchParams.sizes.split(',').filter(Boolean)
    : searchParams.size
    ? [searchParams.size]
    : [];
  const colors = searchParams.colors
    ? searchParams.colors.split(',').filter(Boolean)
    : searchParams.color
    ? [searchParams.color]
    : [];

  const { products, totalCount, hasMore, nextOffset, facets } = await fetchPlpProducts({
    brands,
    sizes,
    colors,
    priceMin: searchParams.price_min ? Number(searchParams.price_min) : undefined,
    priceMax: searchParams.price_max ? Number(searchParams.price_max) : undefined,
    inStock: searchParams.in_stock === 'true',
    sort: searchParams.sort || 'newest',
    limit: 24,
    offset: 0,
  });

  return (
    <main className="min-h-screen bg-white">
      <PlpView
        title="Trending Now"
        subtitle="Fresh seasonal arrivals, social-favorite silhouettes, and curated fashion edits."
        badge="TRENDS"
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Trends' },
        ]}
        products={products}
        totalCount={totalCount}
        hasMore={hasMore}
        nextOffset={nextOffset}
        facets={facets}
        contextParams={{}}
        emptyTitle="No Trending Styles Match Your Filters"
        emptyDescription="Try clearing active filters to view all trending collections and seasonal arrivals."
      />
    </main>
  );
}
