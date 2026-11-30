import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

console.log('--- Phase P08: Product Detail Page (PDP) & Mobile Sticky Strip Test Suite ---');

const repoRoot = process.cwd();
const storefrontRoot = path.join(repoRoot, 'apps', 'storefront');

// 1. Verify PdpImageGallery constraints
console.log('1. Verifying PdpImageGallery border radius & proportions...');
const galleryPath = path.join(storefrontRoot, 'src', 'components', 'pdp', 'pdp-image-gallery.tsx');
const galleryContent = fs.readFileSync(galleryPath, 'utf8');

assert.ok(
  galleryContent.includes('rounded-lg'),
  'PdpImageGallery should use rounded-lg for image containers'
);
assert.ok(
  !galleryContent.includes('rounded-xl') && !galleryContent.includes('rounded-2xl'),
  'PdpImageGallery must not use rounded-xl or rounded-2xl'
);
console.log('   PASS: PdpImageGallery radius constraints verified.');

// 2. Verify PdpView balanced grid, removal of Buy Now, and Mobile Sticky Strip
console.log('2. Verifying PdpView (No Buy Now, Mobile Sticky Strip, Sentinel Docking, Go To Cart)...');
const pdpViewPath = path.join(storefrontRoot, 'src', 'components', 'pdp', 'pdp-view.tsx');
const pdpViewContent = fs.readFileSync(pdpViewPath, 'utf8');

assert.ok(
  pdpViewContent.includes('lg:col-span-6'),
  'PdpView should use balanced 6-column desktop layout (lg:col-span-6)'
);
assert.ok(
  !pdpViewContent.includes('Buy Now'),
  'PdpView must NOT contain "Buy Now" button'
);
assert.ok(
  pdpViewContent.includes('pdp-mobile-sticky-strip'),
  'PdpView must contain dedicated mobile sticky strip'
);
assert.ok(
  pdpViewContent.includes('pdp-details-end-sentinel'),
  'PdpView must contain sentinel anchoring where product details end'
);
assert.ok(
  pdpViewContent.includes('Go To Cart'),
  'PdpView must support "Go To Cart" transition after adding to cart'
);
assert.ok(
  !pdpViewContent.includes('rounded-xl') && !pdpViewContent.includes('rounded-2xl'),
  'PdpView must not use rounded-xl or rounded-2xl'
);
console.log('   PASS: PdpView mobile sticky strip & Buy Now removal verified.');

// 3. Verify MiniPdpModal (No Buy Now, Mobile Strip with Share/Wishlist/Add to Cart)
console.log('3. Verifying MiniPdpModal (No Buy Now, Mobile Strip with Share & Wishlist)...');
const miniPdpPath = path.join(storefrontRoot, 'src', 'components', 'pdp', 'mini-pdp-modal.tsx');
const miniPdpContent = fs.readFileSync(miniPdpPath, 'utf8');

assert.ok(
  !miniPdpContent.includes('Buy Now'),
  'MiniPdpModal must NOT contain "Buy Now" button'
);
assert.ok(
  miniPdpContent.includes('mini-pdp-share-btn'),
  'MiniPdpModal mobile drawer must include Share button'
);
assert.ok(
  miniPdpContent.includes('mini-pdp-wishlist-btn'),
  'MiniPdpModal mobile drawer must include Wishlist button'
);
assert.ok(
  miniPdpContent.includes('Go To Cart'),
  'MiniPdpModal must support "Go To Cart" button transition'
);
assert.ok(
  !miniPdpContent.includes('rounded-t-3xl'),
  'MiniPdpModal mobile drawer must not use rounded-t-3xl'
);
console.log('   PASS: MiniPdpModal verified.');

// 4. Verify PDP Skeletons
console.log('4. Verifying PDP Skeletons...');
const skeletonPath = path.join(storefrontRoot, 'src', 'components', 'ui', 'skeleton.tsx');
const skeletonContent = fs.readFileSync(skeletonPath, 'utf8');
const pdpLoadingPath = path.join(storefrontRoot, 'src', 'app', 'product', '[handle]', 'loading.tsx');
const pdpLoadingContent = fs.readFileSync(pdpLoadingPath, 'utf8');

assert.ok(
  skeletonContent.includes('PDPSkeleton'),
  'PDPSkeleton should be exported'
);
assert.ok(
  !pdpLoadingContent.includes('rounded-xl') && !pdpLoadingContent.includes('rounded-2xl'),
  'PdpLoading page must not use rounded-xl or rounded-2xl'
);
console.log('   PASS: PDP Skeletons verified.');

// 5. Live Server End-to-End HTTP Probing
console.log('5. Probing live PDP HTTP endpoints on port 3000...');
const baseUrl = 'http://localhost:3000';

async function runLiveChecks() {
  // Check live product from Medusa DB (handle: demo-test)
  try {
    const res = await fetch(`${baseUrl}/product/demo-test`);
    assert.strictEqual(
      res.status,
      200,
      `Expected /product/demo-test to return HTTP 200, got ${res.status}`
    );
    const html = await res.text();
    assert.ok(
      html.includes('Demo'),
      'PDP HTML should render product title "Demo"'
    );
    assert.ok(
      html.includes('Add To Cart'),
      'PDP HTML should render "Add To Cart" action button'
    );
    assert.ok(
      !html.includes('Buy Now'),
      'PDP HTML must NOT contain "Buy Now"'
    );
    assert.ok(
      html.includes('pdp-mobile-sticky-strip'),
      'PDP HTML must render mobile sticky bottom strip'
    );
    assert.ok(
      html.includes('pdp-details-end-sentinel'),
      'PDP HTML must render product details end sentinel'
    );
    console.log('   PASS: [200] Live Product PDP (/product/demo-test) with Mobile Sticky Strip');
  } catch (err) {
    console.error('   FAIL: /product/demo-test -', err.message);
    throw err;
  }

  // Check 404 handling for non-existent product
  try {
    const res404 = await fetch(`${baseUrl}/product/definitely-not-found-xyz-999`);
    const html404 = await res404.text();
    assert.ok(
      html404.includes('Product Not Found') || res404.status === 404,
      'Non-existent product should trigger not-found state'
    );
    assert.ok(
      !html404.includes('Add To Cart'),
      'Non-existent product page must not render "Add To Cart"'
    );
    console.log('   PASS: Non-existent Product triggers not-found state cleanly');
  } catch (err) {
    console.error('   FAIL: not-found check -', err.message);
    throw err;
  }
}

await runLiveChecks();

console.log('\n--- ALL P08 TESTS PASSED SUCCESSFULLY (5/5) ---');
