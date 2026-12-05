import React from 'react';
import type { Metadata } from 'next';
import { fetchCmsPage } from '../lib/strapi-client';
import { SectionRenderer } from '../components/sections';
import { HomepageProductFeed } from '../components/home/homepage-product-feed';
import { Container } from '../components/ui/container';
import { EmptyState } from '../components/ui/empty-state';
import { JsonLd } from '../components/seo/json-ld';
import { fetchPlpProducts } from '../lib/commerce';
import { config } from '../config';
import type { CmsPageDto, CmsSection } from '@ecom/types';

export const revalidate = 60; // ISR revalidation every 60 seconds

export async function generateMetadata(): Promise<Metadata> {
  const page = await fetchCmsPage('homepage');

  if (page?.seo) {
    return {
      title: page.seo.metaTitle || 'Ateevra | Made For Your Vibe',
      description:
        page.seo.metaDescription ||
        'Discover high quality fashion, ethnic kurtas, sarees, and modern western silhouettes with fast delivery across India.',
      alternates: {
        canonical: page.seo.canonicalUrl || 'https://ateevra.in',
      },
      robots: page.seo.preventIndexing ? { index: false, follow: false } : { index: true, follow: true },
    };
  }

  return {
    title: 'Ateevra | Made For Your Vibe',
    description:
      'Discover high quality fashion, ethnic kurtas, sarees, and modern western silhouettes with fast delivery across India.',
    alternates: {
      canonical: config.site.url,
    },
    robots: { index: true, follow: true },
  };
}

export default async function HomePage() {
  const page: CmsPageDto | null = await fetchCmsPage('homepage');
  const sections: CmsSection[] = Array.isArray(page?.sections) ? page.sections : [];

  // Fetch initial batch of products from Medusa for the bottom infinite feed
  const feedResult = await fetchPlpProducts({
    limit: 24,
    offset: 0,
    sort: 'relevance',
  });

  const siteUrl = config.site.url.replace(/\/+$/, '');
  const orgJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: config.site.name,
    url: siteUrl,
    logo: `${siteUrl}/images/ateevra-logo-cropped.png`,
  };
  const webSiteJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: config.site.name,
    url: siteUrl,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${siteUrl}/search?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };

  return (
    <main className="min-h-screen bg-white">
      <JsonLd data={[orgJsonLd, webSiteJsonLd]} />
      <h1 className="sr-only">
        {page?.seo?.metaTitle || 'Ateevra | Curated Indian Ethnic & Contemporary Fashion'}
      </h1>
      {/* CMS-driven editorial homepage sections */}
      {sections.length > 0 ? (
        <SectionRenderer sections={sections} />
      ) : (
        <Container size="xl" className="py-6">
          <EmptyState
            title="Storefront campaigns are being updated"
            description="Browse our live catalog below while homepage banners are configured in CMS."
            actionText="Browse Catalog"
            actionHref="/products"
          />
        </Container>
      )}

      {/* Dedicated bottom homepage multi-row infinite product feed */}
      <HomepageProductFeed
        initialProducts={feedResult.products}
        initialTotalCount={feedResult.totalCount}
        initialHasMore={feedResult.hasMore}
        initialNextOffset={feedResult.nextOffset}
      />
    </main>
  );
}
