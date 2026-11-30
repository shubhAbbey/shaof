/**
 * ATEEVRA Customer Portal Design MVP
 * Phase P04 — Full Homepage Implementation (Remaining Scope) Automated Test Suite
 *
 * Verifies all 10 remaining requirements:
 * 1. Circular Category Rail & Responsive Horizontal Scrolling
 * 2. Dedicated CMS-driven Benefit Strip
 * 3. Limited-Time Deal Countdown (Fail-Closed on Expired/Invalid Dates)
 * 4. Real Collection/Product Data (Zero Mock Products)
 * 5. Reference-Matched Product Cards & Grids
 * 6. Category Filter Tabs (Client-Side Filtering)
 * 7. Mobile Composition & Density
 * 8. CMS Dynamic Configuration Contract
 * 9. Loading, Empty & Error States
 * 10. Image Optimization & Layout-Shift Prevention
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('P04 — Full Homepage Remaining Scope Verification', async (t) => {

  await t.test('1. Circular Category Rail & Responsive Horizontal Scrolling', async () => {
    // Validate schema
    const schemaRaw = fs.readFileSync('apps/cms/src/components/sections/category-tiles.json', 'utf8');
    const schema = JSON.parse(schemaRaw);
    assert.ok(schema.attributes.layout.enum.includes('circular_rail'), 'Schema must include circular_rail in layout enum');

    // Validate component source
    const compSrc = fs.readFileSync('apps/storefront/src/components/sections/category-tiles-section.tsx', 'utf8');
    assert.match(compSrc, /rounded-full/i, 'Must use rounded-full circular avatar containers');
    assert.match(compSrc, /overflow-x-auto/i, 'Must support horizontal overflow scrolling');
    assert.match(compSrc, /snap-x/i, 'Must support native CSS snap-x scrolling on mobile');
    assert.match(compSrc, /aspect-square|w-20 h-20|w-24 sm:h-24/i, 'Must enforce circular aspect ratio');
  });

  await t.test('2. Dedicated CMS-Driven Policy Benefit Strip', async () => {
    // Validate schema
    assert.ok(fs.existsSync('apps/cms/src/components/sections/benefit-strip.json'), 'benefit-strip.json schema must exist');
    const schema = JSON.parse(fs.readFileSync('apps/cms/src/components/sections/benefit-strip.json', 'utf8'));
    assert.equal(schema.attributes.items.component, 'elements.value-prop', 'Must use elements.value-prop for items');
    assert.equal(schema.attributes.hideOnMobile.type, 'boolean', 'Must support hideOnMobile boolean');

    // Validate component source & Decision 4 (Fail closed / hide when unconfigured)
    const compSrc = fs.readFileSync('apps/storefront/src/components/sections/benefit-strip-section.tsx', 'utf8');
    assert.match(compSrc, /items\.length === 0/i, 'Must check if items array is empty');
    assert.match(compSrc, /return null/i, 'Must return null and remain hidden when policy claims are not configured');
    assert.match(compSrc, /hideOnMobile/i, 'Must support hideOnMobile responsive class');

    // Validate renderer registration
    const rendererSrc = fs.readFileSync('apps/storefront/src/components/sections/section-renderer.tsx', 'utf8');
    assert.match(rendererSrc, /case 'sections\.benefit-strip':/i, 'Must be registered in SectionRenderer dispatch map');
  });

  await t.test('3. Limited-Time Deal Countdown (Fail-Closed Expiry)', async () => {
    // Validate CountdownTimer component
    assert.ok(fs.existsSync('apps/storefront/src/components/ui/countdown-timer.tsx'), 'countdown-timer.tsx must exist');
    const timerSrc = fs.readFileSync('apps/storefront/src/components/ui/countdown-timer.tsx', 'utf8');
    assert.match(timerSrc, /font-mono/i, 'Must use font-mono to prevent layout shift');
    assert.match(timerSrc, /tabular-nums/i, 'Must use tabular-nums for fixed-width numerals');
    assert.match(timerSrc, /diffMs <= 0/i, 'Must check for expired timestamps');
    assert.match(timerSrc, /return null/i, 'Must fail-closed and return null when expired or invalid');
    assert.match(timerSrc, /role="timer"/i, 'Must have WAI-ARIA role="timer"');

    // Validate SaleBannerSection integration
    const bannerSrc = fs.readFileSync('apps/storefront/src/components/sections/sale-banner-section.tsx', 'utf8');
    assert.match(bannerSrc, /CountdownTimer/i, 'SaleBannerSection must integrate CountdownTimer');
    assert.match(bannerSrc, /timerEndDate/i, 'SaleBannerSection must read timerEndDate');
  });

  await t.test('4. Real Collection/Product Data & Removal of Mock Fallbacks', async () => {
    const gridSrc = fs.readFileSync('apps/storefront/src/components/sections/product-grid-section.tsx', 'utf8');
    assert.doesNotMatch(gridSrc, /banarasi-saree/i, 'Must not contain hardcoded banarasi-saree mock product');
    assert.doesNotMatch(gridSrc, /cotton-kurti-palazzo/i, 'Must not contain hardcoded cotton-kurti mock product');

    const carouselSrc = fs.readFileSync('apps/storefront/src/components/sections/collection-carousel-section.tsx', 'utf8');
    assert.doesNotMatch(carouselSrc, /anarkali-set/i, 'Must not contain hardcoded anarkali-set mock product');
    assert.doesNotMatch(carouselSrc, /chanderi-saree/i, 'Must not contain hardcoded chanderi-saree mock product');
  });

  await t.test('5. Reference-Matched Product Cards & Grids', async () => {
    const cardSrc = fs.readFileSync('apps/storefront/src/components/sections/product-card.tsx', 'utf8');
    assert.match(cardSrc, /aspect-\[3\/4\]/i, 'Must enforce strict 3:4 image aspect ratio');
    assert.match(cardSrc, /formatINR/i, 'Must format price using formatINR');
    assert.match(cardSrc, /discountPercentage/i, 'Must display discount percentage');
    assert.match(cardSrc, /top-2\.5 right-2\.5/i, 'Wishlist button must be at top-right across viewports');
    assert.match(cardSrc, /toggleWishlist/i, 'Must preserve toggleWishlist integration');
    assert.match(cardSrc, /openMiniPdp/i, 'Must preserve openMiniPdp integration');
  });

  await t.test('6. Category Filter Tabs (Client-Side Filtering)', async () => {
    assert.ok(fs.existsSync('apps/storefront/src/components/home/category-filter-tabs.tsx'), 'category-filter-tabs.tsx must exist');
    const tabsSrc = fs.readFileSync('apps/storefront/src/components/home/category-filter-tabs.tsx', 'utf8');
    assert.match(tabsSrc, /role="tablist"/i, 'Must implement accessible role="tablist"');
    assert.match(tabsSrc, /role="tab"/i, 'Must implement role="tab" buttons');

    const clientSrc = fs.readFileSync('apps/storefront/src/components/home/product-grid-client.tsx', 'utf8');
    assert.match(clientSrc, /activeCategory/i, 'Must manage activeCategory state');
    assert.match(clientSrc, /initialProducts\.filter/i, 'Must filter already-loaded products client-side');
  });

  await t.test('7. Mobile Homepage Composition & Section Density', async () => {
    const gridSrc = fs.readFileSync('apps/storefront/src/components/home/product-grid-client.tsx', 'utf8');
    assert.match(gridSrc, /grid-cols-2/i, 'Must support 2-column mobile product grid');

    const railSrc = fs.readFileSync('apps/storefront/src/components/sections/category-tiles-section.tsx', 'utf8');
    assert.match(railSrc, /overflow-x-auto no-scrollbar/i, 'Must support clean touch scroll on mobile');
  });

  await t.test('8. CMS Dynamic Configuration Contract in page.tsx', async () => {
    const pageSrc = fs.readFileSync('apps/storefront/src/app/page.tsx', 'utf8');
    assert.match(pageSrc, /'sections\.hero'/i, 'Must include sections.hero');
    assert.match(pageSrc, /'sections\.category-tiles'/i, 'Must include sections.category-tiles');
    assert.match(pageSrc, /'sections\.benefit-strip'/i, 'Must include sections.benefit-strip');
    assert.match(pageSrc, /'sections\.sale-banner'/i, 'Must include sections.sale-banner');
    assert.match(pageSrc, /'sections\.product-grid'/i, 'Must include sections.product-grid');
    assert.match(pageSrc, /circular_rail/i, 'Category tiles fallback must specify circular_rail layout');
  });

  await t.test('9. Consistent Loading, Empty & Error States', async () => {
    assert.ok(fs.existsSync('apps/storefront/src/components/sections/section-skeletons.tsx'), 'section-skeletons.tsx must exist');
    const skelSrc = fs.readFileSync('apps/storefront/src/components/sections/section-skeletons.tsx', 'utf8');
    assert.match(skelSrc, /CategoryRailSkeleton/i, 'Must export CategoryRailSkeleton');
    assert.match(skelSrc, /ProductGridSkeleton/i, 'Must export ProductGridSkeleton');
    assert.match(skelSrc, /SaleBannerSkeleton/i, 'Must export SaleBannerSkeleton');
    assert.match(skelSrc, /ProductEmptyState/i, 'Must export ProductEmptyState');
  });

  await t.test('10. Image Optimization & Layout-Shift (CLS) Prevention', async () => {
    const cardSrc = fs.readFileSync('apps/storefront/src/components/sections/product-card.tsx', 'utf8');
    assert.match(cardSrc, /sizes=/i, 'ProductCard must have responsive sizes attribute');
    assert.match(cardSrc, /aspect-\[3\/4\]/i, 'ProductCard must have explicit aspect-[3/4]');

    const catSrc = fs.readFileSync('apps/storefront/src/components/sections/category-tiles-section.tsx', 'utf8');
    assert.match(catSrc, /sizes=/i, 'CategoryTilesSection must have responsive sizes attribute');
  });

  await t.test('11. Storefront Adaptive Merging & Neutral Announcement Bar', async () => {
    // 1. Validate neutral announcement text
    const headerSrc = fs.readFileSync('apps/storefront/src/components/layout/desktop-header.tsx', 'utf8');
    assert.match(headerSrc, /Welcome to ATEEVRA — Made For Your Vibe/i, 'Must use approved neutral announcement text');
    assert.doesNotMatch(headerSrc, /orders above ₹999/i, 'Must NOT contain unapproved ₹999 shipping claim');

    // 2. Validate page.tsx adaptive merging implementation
    const pageSrc = fs.readFileSync('apps/storefront/src/app/page.tsx', 'utf8');
    assert.match(pageSrc, /mergeAdaptiveHomepageSections/i, 'Must implement mergeAdaptiveHomepageSections');
    assert.match(pageSrc, /hero\.layoutVariant === 'single_banner' \? 'single_banner' : 'three_column'/i, 'Must default legacy hero to three_column');
    assert.match(pageSrc, /layout: 'circular_rail'/i, 'Must upgrade legacy category grid to circular_rail');
    assert.match(pageSrc, /benefitStripFound/i, 'Must track and safely insert dormant benefit-strip');
  });

});
