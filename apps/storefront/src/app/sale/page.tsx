import React from 'react';
import type { Metadata } from 'next';
import { fetchCmsPage } from '../../lib/strapi-client';
import { constructCmsSeoMetadata } from '../../lib/seo';
import { SectionRenderer } from '../../components/sections';
import { Container } from '../../components/ui/container';
import { EmptyState } from '../../components/ui/empty-state';
import type { CmsPageDto, CmsSection } from '@ecom/types';

export const revalidate = 60; // ISR revalidation every 60 seconds

export async function generateMetadata(): Promise<Metadata> {
  const page: CmsPageDto | null = await fetchCmsPage('sale');

  return constructCmsSeoMetadata(
    page?.seo,
    page?.title || 'Mega Season Finale Sale | Up to 70% Off | Ateevra'
  );
}

export default async function SalePage() {
  const page: CmsPageDto | null = await fetchCmsPage('sale');
  const sections: CmsSection[] = Array.isArray(page?.sections) ? page.sections : [];

  return (
    <main className="min-h-screen bg-white">
      {sections.length > 0 ? (
        <SectionRenderer sections={sections} />
      ) : (
        <Container size="xl" className="py-12">
          <EmptyState
            title="No active sale campaigns"
            description="Sale banners and curated offers are managed in CMS and will appear here once published."
            actionText="Explore Catalog"
            actionHref="/products"
          />
        </Container>
      )}
    </main>
  );
}
