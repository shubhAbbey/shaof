/**
 * Phase P11 Verification Test Suite
 * Tests Payment Selection, Provider Handoff, Result States, Retry Controls & CMS Support:
 * - Strict border radius ceiling (<= 0.5rem / rounded-lg)
 * - Backend payment methods & COD availability check (/api/checkout/methods)
 * - Duplicate-click protection & all handoff states (initiating/gateway_open/verifying/cancelled/failed/pending)
 * - ATEEVRA #881337 Razorpay modal branding
 * - Authoritative server-verified result states on /checkout/success (zero fake ORD- fallback IDs)
 * - Permitted retry controls & approved CMS support entry (CmsSupportCard)
 * - Live /checkout, /checkout/success, and /api/checkout/methods route checks
 */

import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const ROOT_DIR = process.cwd();
const STOREFRONT_DIR = path.join(ROOT_DIR, 'apps', 'storefront');

console.log('--- Phase P11: Payment Handoff & Result States Tests ---\n');

let passedTests = 0;
const totalTests = 6;

const checkoutPath = path.join(STOREFRONT_DIR, 'src', 'app', 'checkout', 'page.tsx');
const successPath = path.join(STOREFRONT_DIR, 'src', 'app', 'checkout', 'success', 'page.tsx');
const supportCardPath = path.join(STOREFRONT_DIR, 'src', 'components', 'checkout', 'cms-support-card.tsx');
const methodsApiPath = path.join(STOREFRONT_DIR, 'src', 'app', 'api', 'checkout', 'methods', 'route.ts');
const orderDetailPath = path.join(STOREFRONT_DIR, 'src', 'app', 'account', 'orders', '[id]', 'page.tsx');

const checkoutContent = fs.readFileSync(checkoutPath, 'utf-8');
const successContent = fs.readFileSync(successPath, 'utf-8');
const supportCardContent = fs.readFileSync(supportCardPath, 'utf-8');
const methodsApiContent = fs.readFileSync(methodsApiPath, 'utf-8');
const orderDetailContent = fs.readFileSync(orderDetailPath, 'utf-8');

// Test 1: Strict Radius Ceiling (<= 0.5rem / rounded-lg)
console.log('Test 1: Border radius constraints across P11 checkout & result surfaces...');
for (const [label, content] of [
  ['src/app/checkout/page.tsx', checkoutContent],
  ['src/app/checkout/success/page.tsx', successContent],
  ['src/components/checkout/cms-support-card.tsx', supportCardContent],
]) {
  assert.equal(
    /rounded-(xl|2xl|3xl)/.test(content),
    false,
    `${label} contains oversized border radius (> 0.5rem)`
  );
  console.log(`  ✓ ${label} strictly capped to max rounded-lg`);
}
passedTests++;
console.log('PASS: Test 1\n');

// Test 2: Backend Payment Methods & COD Availability Integration
console.log('Test 2: Backend payment methods endpoint & COD availability gate...');
assert.ok(methodsApiContent.includes('COD_ENABLED'), 'Methods API must read backend COD_ENABLED rule');
assert.ok(methodsApiContent.includes('requireAuth'), 'Methods API must require authentication');
assert.ok(checkoutContent.includes('/api/checkout/methods'), 'Checkout must fetch backend payment methods');
assert.ok(checkoutContent.includes('codAvailable'), 'Checkout must conditionally render COD from backend state');
assert.ok(checkoutContent.includes('payment-method-cod-unavailable'), 'Checkout must explain when COD is disabled');
passedTests++;
console.log('PASS: Test 2\n');

// Test 3: Duplicate-Click Prevention, Payment States & Canonical Branding
console.log('Test 3: Synchronous duplicate-click lock, handoff states, and #881337 Razorpay theme...');
assert.ok(checkoutContent.includes('isSubmittingRef'), 'Checkout must guard submission with synchronous ref lock');
for (const st of ['initiating', 'gateway_open', 'verifying', 'cancelled', 'failed', 'pending']) {
  assert.ok(checkoutContent.includes(`'${st}'`), `Missing payment state '${st}' in checkout`);
}
assert.ok(checkoutContent.includes("color: '#881337'"), 'Checkout Razorpay modal must use ATEEVRA #881337');
assert.ok(checkoutContent.includes("name: 'ATEEVRA'"), 'Checkout Razorpay modal must use ATEEVRA name');
assert.ok(orderDetailContent.includes("color: '#881337'"), 'Order retry Razorpay modal must use #881337');
assert.ok(orderDetailContent.includes("name: 'ATEEVRA'"), 'Order retry Razorpay modal must use ATEEVRA name');
passedTests++;
console.log('PASS: Test 3\n');

// Test 4: Server-Authoritative Result States & No Fabricated Order IDs
console.log('Test 4: /checkout/success authoritative states & zero hardcoded random order IDs...');
assert.equal(
  /ORD-\$\{?Math\.floor|Math\.random\(\)/.test(successContent),
  false,
  '/checkout/success must never fabricate fake random order IDs'
);
for (const st of ['verifying', 'success', 'pending', 'cancelled', 'failed']) {
  assert.ok(successContent.includes(`'${st}'`), `Missing result state '${st}' on /checkout/success`);
}
assert.ok(successContent.includes('canRetryPayment'), '/checkout/success must enforce backend retry eligibility');
assert.ok(successContent.includes('/retry-payment'), '/checkout/success retry must invoke backend retry endpoint');
assert.ok(successContent.includes('payment-refresh-status-btn'), '/checkout/success pending state must offer status refresh');
passedTests++;
console.log('PASS: Test 4\n');

// Test 5: Approved CMS Support / Help Entry
console.log('Test 5: Approved CMS Support entry integration...');
assert.ok(supportCardContent.includes('useStorefrontCms'), 'CmsSupportCard must read from approved Strapi CMS context');
assert.ok(checkoutContent.includes('<CmsSupportCard'), 'Checkout must expose CMS support entry');
assert.ok(successContent.includes('<CmsSupportCard'), 'Payment result page must expose CMS support entry');
passedTests++;
console.log('PASS: Test 5\n');

// Test 6: Live Route & API Probes
console.log('Test 6: Live server route & auth protection probes (/checkout, /checkout/success, /api/checkout/methods)...');
try {
  const resCheckout = await fetch('http://127.0.0.1:3000/checkout', {
    redirect: 'manual',
    signal: AbortSignal.timeout(15000),
  });
  assert.ok(
    resCheckout.status === 200 || resCheckout.status === 307,
    `Expected HTTP 200 or 307 on /checkout, got ${resCheckout.status}`
  );
  console.log(`  ✓ /checkout responded HTTP ${resCheckout.status}`);

  const resSuccess = await fetch('http://127.0.0.1:3000/checkout/success', {
    redirect: 'manual',
    signal: AbortSignal.timeout(15000),
  });
  assert.ok(
    resSuccess.status === 200 || resSuccess.status === 307,
    `Expected HTTP 200 or 307 on /checkout/success, got ${resSuccess.status}`
  );
  console.log(`  ✓ /checkout/success responded HTTP ${resSuccess.status}`);

  const resMethods = await fetch('http://127.0.0.1:3000/api/checkout/methods', {
    redirect: 'manual',
    signal: AbortSignal.timeout(15000),
  });
  assert.equal(resMethods.status, 401, `Expected 401 unauthorized for unauthenticated GET /api/checkout/methods, got ${resMethods.status}`);
  console.log(`  ✓ GET /api/checkout/methods properly protected (HTTP ${resMethods.status})`);

  passedTests++;
  console.log('PASS: Test 6\n');
} catch (err) {
  console.log(`  ! Live server on 127.0.0.1:3000 check failed (${err.message})`);
  process.exit(1);
}

console.log(`\n========================================`);
console.log(`P11 Test Results: ${passedTests}/${totalTests} Passed (100%)`);
console.log(`========================================\n`);
