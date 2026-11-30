import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { fetchCategoryByHandle, fetchPlpProducts } from '../../../lib/commerce';
import { constructMetadata } from '../../../lib/seo';
import { PlpView } from '../../../components/plp';
import { fetchCmsNavigation, fetchCmsPage } from '../../../lib/strapi-client';
import { NAVIGATION_CATEGORIES } from '../../../data/navigation';
import {
  CategoryHeroBanner,
  SubcategoryRail,
  CategoryCuratedRail,
} from '../../../components/category';
import { SectionRenderer } from '../../../components/sections/section-renderer';
import { SectionErrorBoundary } from '../../../components/sections/section-error-boundary';
import type { CmsCategoryNavItemDto } from '@ecom/types';

export const revalidate = 60; // ISR revalidation every 60 seconds

interface CategoryPlpProps {
  params: {
    handle: string;
  };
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
    sale?: string;
    sub?: string;
    sort?: 'relevance' | 'price_asc' | 'price_desc' | 'newest';
    limit?: string;
    offset?: string;
  };
}

export async function generateMetadata({ params }: CategoryPlpProps): Promise<Metadata> {
  const category = await fetchCategoryByHandle(params.handle);

  if (!category) {
    const cmsNav = await fetchCmsNavigation('header-nav');
    const headerItems = cmsNav?.items as CmsCategoryNavItemDto[] | undefined;
    const navCategory =
      headerItems?.find((c) => c.handle === params.handle) ||
      NAVIGATION_CATEGORIES.find((c) => c.handle === params.handle);
    if (navCategory) {
      return constructMetadata({
        title: `${navCategory.name} Online Collection | Ateevra`,
        description: `Explore the trending ${navCategory.name} collection with authentic styles, premium fabrics, and express delivery across India.`,
        canonicalUrl: `/category/${params.handle}`,
      });
    }
    return {
      title: 'Category Not Found | Ateevra',
      robots: { index: false, follow: false },
    };
  }

  // Canonical URL points to clean category handle
  return constructMetadata({
    title: `${category.name} Collection | Ateevra`,
    description:
      category.description ||
      `Shop high quality ${category.name} online at unbeatable prices. Fast shipping and COD available across India.`,
    canonicalUrl: `/category/${params.handle}`,
  });
}

export default async function CategoryPlpPage({ params, searchParams = {} }: CategoryPlpProps) {
  // 1. Check for CMS dynamic page sections
  let cmsSections = null;
  try {
    const cmsPage = await fetchCmsPage(params.handle);
    if (cmsPage?.sections && cmsPage.sections.length > 0) {
      cmsSections = cmsPage.sections;
    }
  } catch {
    // Non-blocking fallback to standard template
  }

  // 2. Fetch Category from Commerce Backend or Taxonomy Fallback
  const category = await fetchCategoryByHandle(params.handle);

  let categoryName = category?.name;
  let categoryDesc = category?.description;
  let categoryId = category?.id;

  if (!category) {
    const cmsNav = await fetchCmsNavigation('header-nav');
    const headerItems = cmsNav?.items as CmsCategoryNavItemDto[] | undefined;
    const navCat =
      headerItems?.find((c) => c.handle === params.handle) ||
      NAVIGATION_CATEGORIES.find((c) => c.handle === params.handle);

    if (!navCat) {
      notFound();
    }
    categoryName = navCat.name;
    categoryDesc = `Discover our curated range of ${navCat.name} styles.`;
  }

  // 3. Extract and normalize filter params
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
    categoryId,
    categoryHandle: params.handle,
    brands,
    sizes,
    colors,
    priceMin: searchParams.price_min ? Number(searchParams.price_min) : undefined,
    priceMax: searchParams.price_max ? Number(searchParams.price_max) : undefined,
    inStock: searchParams.in_stock === 'true',
    onSaleOnly: searchParams.sale === 'true',
    sort: searchParams.sort || 'relevance',
    limit: 24,
    offset: 0,
  });

  return (
    <main className="min-h-screen bg-white">
      {/* 4A. Render CMS Dynamic Sections if authored */}
      {cmsSections && cmsSections.length > 0 ? (
        <div className="w-full">
          <SectionRenderer sections={cmsSections} />
        </div>
      ) : (
        /* 4B. Reusable Category Landing Template */
        <>
          {/* Hero Lifestyle Banner */}
          <CategoryHeroBanner
            title={categoryName || params.handle}
            categoryHandle={params.handle}
            description={categoryDesc}
            itemCount={totalCount}
          />

          {/* Circular Subcategory Visual Rail */}
          <SubcategoryRail
            categoryHandle={params.handle}
            categoryTitle={`Shop ${categoryName || ''} by Category`}
          />

          {/* Curated Style Edits / Collection Rail */}
          <CategoryCuratedRail
            categoryHandle={params.handle}
            title={`Curated ${categoryName || ''} Edits`}
          />
        </>
      )}

      {/* 5. Integrated PLP Catalog Engine */}
      <PlpView
        title={`${categoryName} Catalog`}
        subtitle={`Explore our complete selection of ${categoryName}. Filter by brand, size, color, or price.`}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Categories', href: '/' },
          { label: categoryName || params.handle },
        ]}
        products={products}
        totalCount={totalCount}
        hasMore={hasMore}
        nextOffset={nextOffset}
        facets={facets}
        contextParams={{ categoryHandle: params.handle }}
        emptyTitle={`No products found in ${categoryName}`}
        emptyDescription={`We are adding new products to our ${categoryName} catalog soon. Please check back shortly or explore other categories.`}
      />
    </main>
  );
}
