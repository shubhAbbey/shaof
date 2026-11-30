import React from 'react';
import type { Metadata } from 'next';
import { fetchCmsPage } from '../../../lib/strapi-client';
import { fetchPlpProducts } from '../../../lib/commerce';
import { constructMetadata } from '../../../lib/seo';
import { PlpView } from '../../../components/plp';
import { CategoryHeroBanner } from '../../../components/category';
import { SectionRenderer } from '../../../components/sections/section-renderer';
import type { CmsSection } from '@ecom/types';

export const revalidate = 60; // ISR revalidation every 60 seconds

interface CampaignPageProps {
  params: {
    slug: string;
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
    sort?: 'relevance' | 'price_asc' | 'price_desc' | 'newest';
    limit?: string;
    offset?: string;
  };
}

function formatCampaignTitle(slug: string): string {
  return slug
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export async function generateMetadata({ params }: CampaignPageProps): Promise<Metadata> {
  let title = formatCampaignTitle(params.slug);
  let description = `Explore the exclusive ${title} seasonal campaign at Ateevra. Handpicked styles, premium fabrics, and limited drops.`;

  try {
    const cmsPage = await fetchCmsPage(params.slug);
    if (cmsPage?.title) {
      title = cmsPage.title;
    }
    if (cmsPage?.description) {
      description = cmsPage.description;
    }
  } catch {
    // Non-blocking fallback
  }

  return constructMetadata({
    title: `${title} | Seasonal Campaign | Ateevra`,
    description,
    canonicalUrl: `/campaign/${params.slug}`,
  });
}

export default async function CampaignPage({ params, searchParams = {} }: CampaignPageProps) {
  let cmsPage = null;
  try {
    cmsPage = await fetchCmsPage(params.slug);
  } catch {
    // Non-blocking fallback
  }

  const campaignTitle = cmsPage?.title || formatCampaignTitle(params.slug);
  const campaignDescription =
    cmsPage?.description ||
    `Curated styles and exclusive seasonal designs for ${campaignTitle}. Limited drops available now.`;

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
    onSaleOnly: searchParams.sale === 'true',
    sort: searchParams.sort || 'relevance',
    limit: 24,
    offset: 0,
  });

  const cmsSections = (cmsPage?.sections || []) as CmsSection[];

  return (
    <main className="min-h-screen bg-white">
      {/* 1. Dynamic CMS Sections if configured */}
      {cmsSections.length > 0 ? (
        <div className="w-full">
          <SectionRenderer sections={cmsSections} />
        </div>
      ) : (
        /* 2. Standard Campaign Landing Hero Banner */
        <CategoryHeroBanner
          title={campaignTitle}
          categoryHandle={params.slug}
          description={campaignDescription}
          itemCount={totalCount}
        />
      )}

      {/* 3. Campaign Filterable Product Feed */}
      <PlpView
        title={`${campaignTitle} Catalog`}
        subtitle={campaignDescription}
        badge="SEASONAL CAMPAIGN"
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Campaigns', href: '/' },
          { label: campaignTitle },
        ]}
        products={products}
        totalCount={totalCount}
        hasMore={hasMore}
        nextOffset={nextOffset}
        facets={facets}
        emptyTitle={`No products available for ${campaignTitle}`}
        emptyDescription="We are currently curating more items for this campaign. Please check back shortly or explore our complete catalog."
      />
    </main>
  );
}
