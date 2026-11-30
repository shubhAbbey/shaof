/**
 * Phase P09 Verification Test Suite
 * Tests Cart, Checkout, Mobile Sticky Strips, Radius Constraints (<= 0.5rem / rounded-lg),
 * and Live Server Integration.
 */

import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const ROOT_DIR = process.cwd();
const STOREFRONT_DIR = path.join(ROOT_DIR, 'apps', 'storefront');

console.log('--- Phase P09: Cart & Checkout Experience Tests ---\n');

let passedTests = 0;
let totalTests = 5;

// Test 1: Strict Radius Capping (<= 0.5rem / rounded-lg) on Cart & Checkout Files
console.log('Test 1: Border radius constraints (zero rounded-xl, rounded-2xl, rounded-3xl)...');
const filesToCheck = [
  path.join(STOREFRONT_DIR, 'src', 'app', 'cart', 'page.tsx'),
  path.join(STOREFRONT_DIR, 'src', 'app', 'checkout', 'page.tsx'),
  path.join(STOREFRONT_DIR, 'src', 'app', 'checkout', 'success', 'page.tsx'),
  path.join(STOREFRONT_DIR, 'src', 'components', 'cart', 'shipping-selector.tsx'),
  path.join(STOREFRONT_DIR, 'src', 'components', 'cart', 'cart-drawer.tsx'),
];

for (const filePath of filesToCheck) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const relPath = path.relative(STOREFRONT_DIR, filePath);
  
  const hasRoundedXl = /rounded-(xl|2xl|3xl)/.test(content);
  assert.equal(
    hasRoundedXl,
    false,
    `File ${relPath} contains prohibited border radius class (> 0.5rem)`
  );
  console.log(`  ✓ ${relPath} strictly capped to max rounded-lg`);
}
passedTests++;
console.log('PASS: Test 1\n');

// Test 2: Cart Page Mobile Sticky Action Strip & Data-TestID Integrity
console.log('Test 2: Cart Page Mobile Sticky Action Strip & TestIDs...');
const cartPageContent = fs.readFileSync(path.join(STOREFRONT_DIR, 'src', 'app', 'cart', 'page.tsx'), 'utf-8');
assert.ok(cartPageContent.includes('data-testid="cart-mobile-sticky-strip"'), 'Missing cart-mobile-sticky-strip testid');
assert.ok(cartPageContent.includes('data-testid="cart-mobile-checkout-btn"'), 'Missing cart-mobile-checkout-btn testid');
assert.ok(cartPageContent.includes('data-testid="cart-mobile-total-amount"'), 'Missing cart-mobile-total-amount testid');
assert.ok(cartPageContent.includes('pb-28 lg:pb-0'), 'Missing mobile bottom padding pb-28 on CartContainer');
assert.ok(cartPageContent.includes('lg:hidden fixed bottom-0'), 'Sticky strip must be mobile only (lg:hidden fixed bottom-0)');
assert.ok(cartPageContent.includes('data-testid="cart-address-slot"'), 'Missing cart-address-slot');
assert.ok(cartPageContent.includes('data-testid="cart-coupon-slot"'), 'Missing cart-coupon-slot');
assert.ok(cartPageContent.includes('data-testid="cart-total-amount"'), 'Missing cart-total-amount');
passedTests++;
console.log('PASS: Test 2\n');

// Test 3: Checkout Page Mobile Sticky Action Strip & Payment Options
console.log('Test 3: Checkout Page Mobile Sticky Strip & Multi-Payment Integration...');
const checkoutPageContent = fs.readFileSync(path.join(STOREFRONT_DIR, 'src', 'app', 'checkout', 'page.tsx'), 'utf-8');
assert.ok(checkoutPageContent.includes('data-testid="checkout-mobile-sticky-strip"'), 'Missing checkout-mobile-sticky-strip testid');
assert.ok(checkoutPageContent.includes('data-testid="checkout-mobile-submit-btn"'), 'Missing checkout-mobile-submit-btn testid');
assert.ok(checkoutPageContent.includes('data-testid="checkout-mobile-total-amount"'), 'Missing checkout-mobile-total-amount testid');
assert.ok(checkoutPageContent.includes('pb-28 lg:pb-0'), 'Missing mobile bottom padding pb-28 on CheckoutContainer');
assert.ok(checkoutPageContent.includes('data-testid="checkout-address-step"'), 'Missing checkout-address-step');
assert.ok(checkoutPageContent.includes('data-testid="checkout-shipping-step"'), 'Missing checkout-shipping-step');
assert.ok(checkoutPageContent.includes('data-testid="checkout-payment-step"'), 'Missing checkout-payment-step');
assert.ok(checkoutPageContent.includes('payment-method-upi'), 'Missing payment-method-upi testid');
assert.ok(checkoutPageContent.includes('payment-method-card'), 'Missing payment-method-card testid');
assert.ok(checkoutPageContent.includes('payment-method-netbanking'), 'Missing payment-method-netbanking testid');
assert.ok(checkoutPageContent.includes('payment-method-cod'), 'Missing payment-method-cod testid');
passedTests++;
console.log('PASS: Test 3\n');

// Test 4: Skeletons Capped to rounded-lg
console.log('Test 4: Skeleton Components Radius Capping...');
const skeletonContent = fs.readFileSync(path.join(STOREFRONT_DIR, 'src', 'components', 'ui', 'skeleton.tsx'), 'utf-8');
// Check CartSkeleton, CheckoutSkeleton
const cartSkeletonMatch = skeletonContent.match(/export const CartSkeleton[\s\S]*?CartSkeleton\.displayName/);
assert.ok(cartSkeletonMatch, 'CartSkeleton not found');
assert.equal(/rounded-(xl|2xl|3xl)/.test(cartSkeletonMatch[0]), false, 'CartSkeleton contains prohibited rounded class');

const checkoutSkeletonMatch = skeletonContent.match(/export const CheckoutSkeleton[\s\S]*?CheckoutSkeleton\.displayName/);
assert.ok(checkoutSkeletonMatch, 'CheckoutSkeleton not found');
assert.equal(/rounded-(xl|2xl|3xl)/.test(checkoutSkeletonMatch[0]), false, 'CheckoutSkeleton contains prohibited rounded class');
passedTests++;
console.log('PASS: Test 4\n');

// Test 5: Live Server Cart Route Probing
console.log('Test 5: Live Server Route Probing (/cart)...');
try {
  const res = await fetch('http://127.0.0.1:3000/cart');
  assert.equal(res.status, 200, `Expected HTTP 200 from /cart, got ${res.status}`);
  const html = await res.text();
  assert.ok(html.includes('Shopping Bag') || html.includes('Your Shopping Bag is Empty'), 'Cart HTML does not contain expected title');
  console.log(`  ✓ /cart responded HTTP ${res.status}`);
  passedTests++;
  console.log('PASS: Test 5\n');
} catch (err) {
  console.error('Failed to probe live server:', err.message);
  process.exit(1);
}

console.log(`\n========================================`);
console.log(`P09 Test Results: ${passedTests}/${totalTests} Passed (100%)`);
console.log(`========================================\n`);
