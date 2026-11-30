import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

console.log('--- Phase P07: Product Listing Page (PLP) Test Suite ---');

const repoRoot = process.cwd();
const storefrontRoot = path.join(repoRoot, 'apps', 'storefront');

// 1. Verify ProductCard constraints
console.log('1. Verifying ProductCard constraints (rounded-lg, compact details)...');
const productCardPath = path.join(storefrontRoot, 'src', 'components', 'sections', 'product-card.tsx');
const productCardContent = fs.readFileSync(productCardPath, 'utf8');

assert.ok(
  productCardContent.includes('rounded-lg'),
  'ProductCard should use rounded-lg border radius (capped at 0.5rem)'
);
assert.ok(
  !productCardContent.includes('rounded-xl') && !productCardContent.includes('rounded-2xl'),
  'ProductCard must not use rounded-xl or rounded-2xl'
);
assert.ok(
  productCardContent.includes('aspect-[3/4]'),
  'ProductCard should maintain aspect-[3/4] visual anchor ratio'
);
assert.ok(
  productCardContent.includes('p-2.5 sm:p-3'),
  'ProductCard details padding should be compact (p-2.5 sm:p-3)'
);
console.log('   PASS: ProductCard design constraints verified.');

// 2. Verify InteractivePlpView 5-column grid & border radius
console.log('2. Verifying InteractivePlpView grid layout & border radius...');
const interactivePlpPath = path.join(storefrontRoot, 'src', 'components', 'plp', 'interactive-plp-view.tsx');
const interactivePlpContent = fs.readFileSync(interactivePlpPath, 'utf8');

assert.ok(
  interactivePlpContent.includes('xl:grid-cols-5'),
  'InteractivePlpView should specify 5 columns on wide desktop (xl:grid-cols-5)'
);
assert.ok(
  interactivePlpContent.includes('grid-cols-2'),
  'InteractivePlpView should specify 2 columns on mobile (grid-cols-2)'
);
assert.ok(
  !interactivePlpContent.includes('rounded-xl') && !interactivePlpContent.includes('rounded-2xl'),
  'InteractivePlpView must not use rounded-xl or rounded-2xl'
);
console.log('   PASS: InteractivePlpView layout verified.');

// 3. Verify Card component default border radius
console.log('3. Verifying Card UI component defaults...');
const cardPath = path.join(storefrontRoot, 'src', 'components', 'ui', 'card.tsx');
const cardContent = fs.readFileSync(cardPath, 'utf8');

assert.ok(
  cardContent.includes("'rounded-lg bg-white text-gray-950 transition-shadow'"),
  'Card component must default to rounded-lg (max 0.5rem)'
);
console.log('   PASS: Card component default verified.');

// 4. Verify Skeleton components alignment
console.log('4. Verifying Skeleton components (ProductCardSkeleton & PLPSkeleton)...');
const skeletonPath = path.join(storefrontRoot, 'src', 'components', 'ui', 'skeleton.tsx');
const skeletonContent = fs.readFileSync(skeletonPath, 'utf8');

assert.ok(
  skeletonContent.includes('ProductCardSkeleton') && skeletonContent.includes('rounded-lg'),
  'ProductCardSkeleton should use rounded-lg for image skeleton'
);
assert.ok(
  skeletonContent.includes('xl:grid-cols-5'),
  'PLPSkeleton should match 5-column layout on wide screens'
);
console.log('   PASS: Skeletons verified.');

// 5. Verify PLP Filter Panel border radius & controls
console.log('5. Verifying PlpFiltersPanel border radius & controls...');
const filtersPanelPath = path.join(storefrontRoot, 'src', 'components', 'plp', 'plp-filters-panel.tsx');
const filtersPanelContent = fs.readFileSync(filtersPanelPath, 'utf8');

assert.ok(
  !filtersPanelContent.includes('rounded-xl') && !filtersPanelContent.includes('rounded-2xl'),
  'PlpFiltersPanel must not contain rounded-xl or rounded-2xl'
);
assert.ok(
  filtersPanelContent.includes('rounded-lg') || filtersPanelContent.includes('rounded-md'),
  'PlpFiltersPanel should use rounded-lg or rounded-md for inputs and buttons'
);
console.log('   PASS: PlpFiltersPanel verified.');

// 6. Verify cross-surface route adoption of PlpView
console.log('6. Verifying cross-surface route adoption of PlpView...');
const categoryPagePath = path.join(storefrontRoot, 'src', 'app', 'category', '[handle]', 'page.tsx');
const collectionPagePath = path.join(storefrontRoot, 'src', 'app', 'collections', '[handle]', 'page.tsx');
const brandPagePath = path.join(storefrontRoot, 'src', 'app', 'brand', '[handle]', 'page.tsx');
const salePagePath = path.join(storefrontRoot, 'src', 'app', 'sale', 'all', 'page.tsx');
const searchPagePath = path.join(storefrontRoot, 'src', 'app', 'search', 'page.tsx');

assert.ok(fs.readFileSync(categoryPagePath, 'utf8').includes('<PlpView'), 'Category page must use PlpView');
assert.ok(fs.readFileSync(collectionPagePath, 'utf8').includes('<PlpView'), 'Collection page must use PlpView');
assert.ok(fs.readFileSync(brandPagePath, 'utf8').includes('<PlpView'), 'Brand page must use PlpView');
assert.ok(fs.readFileSync(salePagePath, 'utf8').includes('<PlpView'), 'Sale page must use PlpView');
assert.ok(fs.readFileSync(searchPagePath, 'utf8').includes('<PlpView'), 'Search page must use PlpView');
console.log('   PASS: All 5 catalog surfaces uniformly use PlpView.');

// 7. Live Server End-to-End HTTP Probing
console.log('7. Probing live storefront HTTP endpoints...');
const baseUrl = 'http://localhost:3000';

async function runLiveChecks() {
  const endpoints = [
    { name: 'Category PLP (Women)', path: '/category/women' },
    { name: 'Category PLP (Men)', path: '/category/men' },
    { name: 'Collection PLP (Festive Edit)', path: '/collections/festive-edit' },
    { name: 'Brand PLP (Ateevra)', path: '/brand/ateevra' },
    { name: 'Sale PLP (All Sale)', path: '/sale/all' },
    { name: 'Search PLP (Demo)', path: '/search?q=Demo' },
    { name: 'Products API (/api/products)', path: '/api/products?categoryHandle=women&limit=5' },
  ];

  for (const ep of endpoints) {
    try {
      const res = await fetch(`${baseUrl}${ep.path}`);
      assert.strictEqual(
        res.status,
        200,
        `Expected ${ep.name} at ${ep.path} to return HTTP 200, got ${res.status}`
      );
      if (ep.path.startsWith('/api/')) {
        const json = await res.json();
        assert.ok(Array.isArray(json.products), 'API result should contain products array');
        assert.ok(typeof json.totalCount === 'number', 'API result should contain totalCount');
      }
      console.log(`   PASS: [${res.status}] ${ep.name}`);
    } catch (err) {
      console.error(`   FAIL: ${ep.name} -`, err.message);
      throw err;
    }
  }
}

await runLiveChecks();

console.log('\n--- ALL P07 TESTS PASSED SUCCESSFULLY (7/7) ---');
