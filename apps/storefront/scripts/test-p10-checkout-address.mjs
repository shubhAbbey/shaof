/**
 * Phase P10 Verification Test Suite
 * Tests Checkout Address & Delivery Experience:
 * - Strict border radius ceiling (<= 0.5rem / rounded-lg) across checkout, shipping-selector, address-drawer
 * - Zero leftover PII console.log in AddressDrawer
 * - HTML5 autoComplete attributes & single-column mobile form grid in AddressDrawer
 * - 3-step Checkout progress indicator & Edit Bag link in CheckoutPage
 * - Embedded ShippingSelector support & canonical #881337 / semantic-primary tokens
 * - Live /checkout route check
 */

import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const ROOT_DIR = process.cwd();
const STOREFRONT_DIR = path.join(ROOT_DIR, 'apps', 'storefront');

console.log('--- Phase P10: Checkout Address & Delivery Experience Tests ---\n');

let passedTests = 0;
const totalTests = 6;

const checkoutPath = path.join(STOREFRONT_DIR, 'src', 'app', 'checkout', 'page.tsx');
const addressDrawerPath = path.join(STOREFRONT_DIR, 'src', 'components', 'address', 'address-drawer.tsx');
const shippingSelectorPath = path.join(STOREFRONT_DIR, 'src', 'components', 'cart', 'shipping-selector.tsx');

const checkoutContent = fs.readFileSync(checkoutPath, 'utf-8');
const addressDrawerContent = fs.readFileSync(addressDrawerPath, 'utf-8');
const shippingSelectorContent = fs.readFileSync(shippingSelectorPath, 'utf-8');

// Test 1: Strict Radius Ceiling (<= 0.5rem / rounded-lg)
console.log('Test 1: Border radius constraints (zero rounded-xl, rounded-2xl, rounded-3xl)...');
for (const [label, content] of [
  ['src/app/checkout/page.tsx', checkoutContent],
  ['src/components/address/address-drawer.tsx', addressDrawerContent],
  ['src/components/cart/shipping-selector.tsx', shippingSelectorContent],
]) {
  assert.equal(
    /rounded-(xl|2xl|3xl)/.test(content),
    false,
    `${label} still contains oversized border radius (> 0.5rem)`
  );
  console.log(`  ✓ ${label} strictly capped to max rounded-lg`);
}
passedTests++;
console.log('PASS: Test 1\n');

// Test 2: AddressDrawer Security Hygiene, Autofill, and Mobile Layout
console.log('Test 2: AddressDrawer hygiene (zero console.log PII), autofill, and single-column mobile grid...');
assert.equal(/console\.log\s*\(/.test(addressDrawerContent), false, 'AddressDrawer must not contain console.log calls');
for (const autoCompleteVal of [
  'autoComplete="name"',
  'autoComplete="tel-national"',
  'autoComplete="address-line1"',
  'autoComplete="address-line2"',
  'autoComplete="address-level2"',
  'autoComplete="postal-code"',
  'autoComplete="address-level1"',
]) {
  assert.ok(addressDrawerContent.includes(autoCompleteVal), `Missing ${autoCompleteVal} in AddressDrawer`);
}
assert.ok(addressDrawerContent.includes('grid-cols-1 sm:grid-cols-2'), 'City & PIN Code must stack cleanly on mobile');
assert.ok(addressDrawerContent.includes('aria-invalid={Boolean(formErrors.state)}'), 'State select must expose aria-invalid');
passedTests++;
console.log('PASS: Test 2\n');

// Test 3: Checkout 3-Step Progress Stepper & Edit Bag Link
console.log('Test 3: Checkout 3-Step Progress Stepper & Editable Bag Link...');
assert.ok(checkoutContent.includes('data-testid="checkout-progress-stepper"'), 'Missing checkout-progress-stepper');
assert.ok(checkoutContent.includes('id="checkout-address-step"'), 'Missing id="checkout-address-step"');
assert.ok(checkoutContent.includes('id="checkout-shipping-step"'), 'Missing id="checkout-shipping-step"');
assert.ok(checkoutContent.includes('id="checkout-payment-step"'), 'Missing id="checkout-payment-step"');
assert.ok(checkoutContent.includes('data-testid="checkout-edit-bag-link"'), 'Missing Edit Bag link in Order Summary');
assert.ok(checkoutContent.includes('href="/cart"'), 'Edit Bag link must point to /cart');
assert.ok(checkoutContent.includes('<ShippingSelector embedded />'), 'Checkout Step 2 must use embedded ShippingSelector');
passedTests++;
console.log('PASS: Test 3\n');

// Test 4: ShippingSelector Embedded Mode & Semantic Primary Token Alignment
console.log('Test 4: ShippingSelector embedded mode & canonical semantic-primary alignment...');
assert.ok(shippingSelectorContent.includes('embedded?: boolean'), 'Missing embedded prop on ShippingSelector');
assert.ok(shippingSelectorContent.includes('role="radiogroup"'), 'Missing role="radiogroup" on shipping options');
assert.ok(shippingSelectorContent.includes('border-semantic-primary'), 'ShippingSelector selected state should use semantic-primary');
assert.ok(checkoutContent.includes('bg-semantic-primary'), 'Checkout stepper/badges should use semantic-primary');
assert.ok(checkoutContent.includes('text-semantic-primary'), 'Checkout totals/buttons should use semantic-primary');
passedTests++;
console.log('PASS: Test 4\n');

// Test 5: Cart/Address Refresh Integration on Checkout
console.log('Test 5: Address change cart refresh sync on Checkout...');
assert.ok(
  checkoutContent.includes('lastSyncedAddrIdRef') && checkoutContent.includes('refreshCart()'),
  'Checkout should sync cart shipping options once when selectedAddress changes'
);
passedTests++;
console.log('PASS: Test 5\n');

// Test 6: Live Server Route Check (/checkout & /cart)
console.log('Test 6: Live Server Route Probing (/checkout & /cart)...');
try {
  const resCheckout = await fetch('http://127.0.0.1:3000/checkout', {
    redirect: 'manual',
    signal: AbortSignal.timeout(15000),
  });
  assert.ok(
    resCheckout.status === 200 || resCheckout.status === 307,
    `Expected HTTP 200 or 307 auth redirect from /checkout, got ${resCheckout.status}`
  );
  console.log(`  ✓ /checkout responded HTTP ${resCheckout.status}${resCheckout.status === 307 ? ' (middleware protected -> /login)' : ''}`);

  const resCart = await fetch('http://127.0.0.1:3000/cart', {
    signal: AbortSignal.timeout(15000),
  });
  assert.equal(resCart.status, 200, `Expected HTTP 200 from /cart, got ${resCart.status}`);
  console.log(`  ✓ /cart responded HTTP ${resCart.status}`);
  passedTests++;
  console.log('PASS: Test 6\n');
} catch (err) {
  console.log(`  ! Live server on 127.0.0.1:3000 not reachable during Test 6 (${err.message})`);
  process.exit(1);
}

console.log(`\n========================================`);
console.log(`P10 Test Results: ${passedTests}/${totalTests} Passed (100%)`);
console.log(`========================================\n`);
