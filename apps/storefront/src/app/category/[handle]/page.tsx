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
import { getStrapiMediaUrl } from '../../../lib/strapi-client';
import { config } from '../../../config';
import { JsonLd } from '../../../components/seo/json-ld';
import type { SubcategoryItem } from '../../../components/category/subcategory-rail';
import type { CategoryCuratedItem } from '../../../components/category/category-curated-rail';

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
  // 1 & 2. Concurrently fetch CMS page sections, commerce category, and header navigation
  const [cmsPage, category, cmsNav] = await Promise.all([
    fetchCmsPage(params.handle).catch(() => null),
    fetchCategoryByHandle(params.handle),
    fetchCmsNavigation('header-nav'),
  ]);
  const cmsSections = cmsPage?.sections && cmsPage.sections.length > 0 ? cmsPage.sections : null;

  const headerItems = cmsNav?.items as (CmsCategoryNavItemDto & { image?: string })[] | undefined;
  const subNavMatch = headerItems
    ?.flatMap((c) => c.groups || [])
    .flatMap((g) => g.items || [])
    .find(
      (item) =>
        item.href === `/category/${params.handle}` ||
        item.href?.endsWith(`/category/${params.handle}`)
    );

  const navCat =
    headerItems?.find((c) => c.handle === params.handle) ||
    NAVIGATION_CATEGORIES.find((c) => c.handle === params.handle);

  if (!category && !navCat && !subNavMatch) {
    notFound();
  }

  const categoryName = category?.name || navCat?.name || subNavMatch?.label || params.handle;
  const categoryDesc = category?.description || '';
  const categoryBannerRaw = (navCat as any)?.image || (subNavMatch as any)?.image;
  const categoryBannerUrl = categoryBannerRaw ? getStrapiMediaUrl(categoryBannerRaw) : undefined;
  const categoryId = category?.id;

  const subcategoryItems: SubcategoryItem[] = [];
  if (navCat?.groups) {
    for (const grp of navCat.groups) {
      for (const item of grp.items || []) {
        if (item.label && item.href) {
          subcategoryItems.push({
            label: item.label,
            href: item.href,
            imageUrl: (item as any).image ? getStrapiMediaUrl((item as any).image) : undefined,
          });
        }
      }
    }
  }

  const curatedItems: CategoryCuratedItem[] = (navCat?.featured || []).map((feat, idx) => ({
    id: `featured-${idx}`,
    title: feat.title,
    href: feat.href,
    imageUrl: feat.image ? getStrapiMediaUrl(feat.image) : undefined,
  }));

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

  const baseUrl = config.site.url.replace(/\/+$/, '');
  const categoryUrl = `${baseUrl}/category/${params.handle}`;
  const collectionJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `${categoryName} Collection`,
    description: categoryDesc || `Explore the ${categoryName} collection on ${config.site.name}.`,
    url: categoryUrl,
  };
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${baseUrl}/` },
      { '@type': 'ListItem', position: 2, name: categoryName || params.handle, item: categoryUrl },
    ],
  };

  return (
    <main className="min-h-screen bg-white">
      <JsonLd data={[collectionJsonLd, breadcrumbJsonLd]} />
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
            imageUrl={categoryBannerUrl}
            itemCount={totalCount}
          />

          {/* Circular Subcategory Visual Rail */}
          <SubcategoryRail
            categoryHandle={params.handle}
            categoryTitle={`Shop ${categoryName || ''} by Category`}
            items={subcategoryItems}
          />

          {/* Curated Style Edits / Collection Rail */}
          <CategoryCuratedRail
            categoryHandle={params.handle}
            title={`Curated ${categoryName || ''} Edits`}
            items={curatedItems}
          />
        </>
      )}

      {/* 5. Integrated PLP Catalog Engine */}
      <PlpView
        title={`${categoryName} Catalog`}
        subtitle={`Explore our complete selection of ${categoryName}. Filter by brand, size, color, or price.`}
        headingLevel={cmsSections && cmsSections.length > 0 ? 1 : 2}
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
