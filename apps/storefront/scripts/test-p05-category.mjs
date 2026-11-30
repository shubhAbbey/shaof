/**
 * Phase P05 — Category & Campaign Landing Pages Automated Test Suite
 *
 * Validates:
 * 1. CategoryHeroBanner editorial presentation & responsive tokens
 * 2. SubcategoryRail circular avatars (w-24 to w-32) & left alignment
 * 3. CategoryCuratedRail smaller card sizing & bottom overlay
 * 4. Category landing page template composition & dynamic CMS integration
 * 5. Campaign landing page route & error boundaries
 * 6. Taxonomy resolution, subcategory coverage & canonical SEO metadata
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const baseDir = path.resolve('apps/storefront');

describe('Phase P05: Category & Campaign Landing Pages', () => {
  const categoryHeroTsx = fs.readFileSync(
    path.join(baseDir, 'src/components/category/category-hero-banner.tsx'),
    'utf8'
  );
  const subcategoryRailTsx = fs.readFileSync(
    path.join(baseDir, 'src/components/category/subcategory-rail.tsx'),
    'utf8'
  );
  const categoryCuratedTsx = fs.readFileSync(
    path.join(baseDir, 'src/components/category/category-curated-rail.tsx'),
    'utf8'
  );
  const categoryPageTsx = fs.readFileSync(
    path.join(baseDir, 'src/app/category/[handle]/page.tsx'),
    'utf8'
  );
  const campaignPageTsx = fs.readFileSync(
    path.join(baseDir, 'src/app/campaign/[slug]/page.tsx'),
    'utf8'
  );

  describe('1. CategoryHeroBanner Editorial Architecture', () => {
    it('exports CategoryHeroBanner with responsive banner heights', () => {
      assert.ok(categoryHeroTsx.includes('export const CategoryHeroBanner'));
      assert.ok(categoryHeroTsx.includes('h-44 sm:h-56 md:h-64 lg:h-72'), 'Responsive hero heights');
    });

    it('implements left-aligned typography and Ateevra badge', () => {
      assert.ok(categoryHeroTsx.includes('text-left'), 'Left-aligned content container');
      assert.ok(categoryHeroTsx.includes('Ateevra Collection'), 'Ateevra Collection category badge');
      assert.ok(categoryHeroTsx.includes('bg-brand-900'), 'Brand 900 accent badge');
    });

    it('supports lifestyle image with gradient overlay for text readability', () => {
      assert.ok(categoryHeroTsx.includes('CATEGORY_BANNER_MAP'), 'Category lifestyle image mapping');
      assert.ok(categoryHeroTsx.includes('bg-gradient-to-r from-black/75'), 'Contrast gradient scrim');
    });
  });

  describe('2. SubcategoryRail Visual Discovery Architecture', () => {
    it('exports SubcategoryRail and renders enlarged circular avatars matching P04', () => {
      assert.ok(subcategoryRailTsx.includes('export const SubcategoryRail'));
      assert.ok(
        subcategoryRailTsx.includes('w-24 h-24 sm:w-28 sm:h-28 md:w-32 md:h-32'),
        'Enlarged circular avatars (w-24 to w-32)'
      );
      assert.ok(subcategoryRailTsx.includes('aspect-square'), 'Square aspect ratio for circular frame');
      assert.ok(subcategoryRailTsx.includes('rounded-full'), 'Full circular border-radius');
    });

    it('enforces left-alignment and horizontal smooth scrolling', () => {
      assert.ok(subcategoryRailTsx.includes('text-left'), 'Left-aligned section heading');
      assert.ok(subcategoryRailTsx.includes('overflow-x-auto no-scrollbar'), 'Horizontal touch-friendly scroll');
      assert.ok(subcategoryRailTsx.includes('justify-start'), 'Left-aligned rail items');
    });

    it('provides rich subcategory coverage across primary categories', () => {
      assert.ok(subcategoryRailTsx.includes('Kurta Sets'), 'Women subcategory Kurta Sets');
      assert.ok(subcategoryRailTsx.includes('Sarees'), 'Women subcategory Sarees');
      assert.ok(subcategoryRailTsx.includes('Casual Shirts'), 'Men subcategory Casual Shirts');
      assert.ok(subcategoryRailTsx.includes('Plus Kurtis'), 'Curve subcategory Plus Kurtis');
    });
  });

  describe('3. CategoryCuratedRail Style Edits Architecture', () => {
    it('exports CategoryCuratedRail with proportional smaller card sizing', () => {
      assert.ok(categoryCuratedTsx.includes('export const CategoryCuratedRail'));
      assert.ok(
        categoryCuratedTsx.includes('w-[140px] sm:w-[170px] md:w-[190px]'),
        'Proportional smaller card sizing (P04 alignment)'
      );
      assert.ok(categoryCuratedTsx.includes('aspect-[4/5]'), 'Clean 4:5 fashion card aspect ratio');
    });

    it('positions title overlay at bottom without distracting sub-text', () => {
      assert.ok(categoryCuratedTsx.includes('bg-gradient-to-t from-black/85'), 'Bottom gradient overlay');
      assert.ok(categoryCuratedTsx.includes('line-clamp-2'), 'Title line-clamping');
      assert.ok(categoryCuratedTsx.includes('text-left'), 'Left-aligned card text');
    });

    it('provides curated collections for top categories', () => {
      assert.ok(categoryCuratedTsx.includes('Festive Silk Edit'), 'Women curated edit');
      assert.ok(categoryCuratedTsx.includes('Minimalist Linens'), 'Men curated edit');
      assert.ok(categoryCuratedTsx.includes('Body Confident Fits'), 'Curve curated edit');
    });
  });

  describe('4. Category Landing Page Template Integration', () => {
    it('composes CategoryHeroBanner, SubcategoryRail, CategoryCuratedRail, and PlpView', () => {
      assert.ok(categoryPageTsx.includes('<CategoryHeroBanner'), 'Includes hero banner');
      assert.ok(categoryPageTsx.includes('<SubcategoryRail'), 'Includes circular subcategory rail');
      assert.ok(categoryPageTsx.includes('<CategoryCuratedRail'), 'Includes curated collection rail');
      assert.ok(categoryPageTsx.includes('<PlpView'), 'Includes integrated PLP catalog');
    });

    it('supports CMS dynamic zone rendering via SectionRenderer when authored', () => {
      assert.ok(categoryPageTsx.includes('fetchCmsPage(params.handle)'), 'Queries CMS for page sections');
      assert.ok(categoryPageTsx.includes('<SectionRenderer sections={cmsSections} />'), 'Renders CMS sections');
    });

    it('generates canonical SEO metadata with clean URLs', () => {
      assert.ok(categoryPageTsx.includes('export async function generateMetadata'), 'Exports generateMetadata');
      assert.ok(
        categoryPageTsx.includes('canonicalUrl: `/category/${params.handle}`'),
        'Generates canonical category URL'
      );
    });

    it('implements defensive fallback when category is not found', () => {
      assert.ok(categoryPageTsx.includes('notFound()'), 'Triggers notFound for invalid categories');
    });
  });

  describe('5. Campaign Landing Page Route Architecture', () => {
    it('renders dynamic campaign landing template with SectionRenderer', () => {
      assert.ok(campaignPageTsx.includes('fetchCmsPage(params.slug)'), 'Queries CMS for campaign page');
      assert.ok(campaignPageTsx.includes('<SectionRenderer sections={cmsSections} />'), 'Renders CMS dynamic zones');
      assert.ok(campaignPageTsx.includes('<PlpView'), 'Includes campaign PLP catalog');
    });

    it('includes loading and error boundaries for campaign route', () => {
      const loadingPath = path.join(baseDir, 'src/app/campaign/[slug]/loading.tsx');
      const errorPath = path.join(baseDir, 'src/app/campaign/[slug]/error.tsx');
      assert.ok(fs.existsSync(loadingPath), 'Campaign loading.tsx must exist');
      assert.ok(fs.existsSync(errorPath), 'Campaign error.tsx must exist');
    });
  });
});
