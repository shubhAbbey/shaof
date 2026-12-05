/**
 * Phase P12 Verification Test Suite
 * Tests Wishlist, Customer Account, Auth Entry Points & Order History/Detail:
 * - Strict border radius ceiling (<= 0.5rem / rounded-lg) across all P12 pages/components
 * - /account saved addresses integration (AddressContext), Sign-Out confirmation dialog & toast feedback, compact mobile nav
 * - Auth forms mobile overflow prevention (size={1}, min-w-0, autoComplete="tel-national"), OTP input sizing & CMS siteName
 * - Wishlist Move-to-Bag contrast (AteevraLoader variant="white"), semantic-primary tokens & catalog CTA
 * - Order History & Detail CMS support integration, canonical tokens & valid Tailwind classes
 */

import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const ROOT_DIR = process.cwd();
const STOREFRONT_DIR = path.join(ROOT_DIR, 'apps', 'storefront');

console.log('--- Phase P12: Wishlist, Account & Orders Tests ---\n');

let passedTests = 0;
const totalTests = 6;

const readSrc = (rel) => fs.readFileSync(path.join(STOREFRONT_DIR, 'src', rel), 'utf-8');

const files = {
  wishlist: readSrc('app/wishlist/page.tsx'),
  account: readSrc('app/account/page.tsx'),
  orders: readSrc('app/account/orders/page.tsx'),
  orderDetail: readSrc('app/account/orders/[id]/page.tsx'),
  login: readSrc('app/login/page.tsx'),
  register: readSrc('app/register/page.tsx'),
  authModal: readSrc('components/auth/auth-modal.tsx'),
  loginForm: readSrc('components/auth/login-form.tsx'),
  registerForm: readSrc('components/auth/register-form.tsx'),
  otpInput: readSrc('components/auth/otp-input.tsx'),
};

// Test 1: Strict Radius Ceiling (<= 0.5rem / rounded-lg)
console.log('Test 1: Border radius ceiling across all Phase P12 surfaces...');
for (const [name, content] of Object.entries(files)) {
  assert.equal(
    /rounded-(xl|2xl|3xl|t-2xl)/.test(content),
    false,
    `${name} still contains oversized border radius (> 0.5rem)`
  );
  console.log(`  ✓ ${name} strictly capped to max rounded-lg`);
}
passedTests++;
console.log('PASS: Test 1\n');

// Test 2: Account Landing Features (Saved Addresses, Sign-Out Confirmation, Compact Mobile Nav)
console.log('Test 2: /account saved addresses, sign-out confirmation dialog & compact mobile nav...');
assert.ok(files.account.includes('data-testid="account-saved-addresses"'), 'Missing saved addresses card on /account');
assert.ok(files.account.includes('openAddressDrawer'), '/account must reuse AddressContext drawer');
assert.ok(files.account.includes('data-testid="account-signout-btn"'), 'Missing Sign Out trigger button');
assert.ok(files.account.includes('data-testid="confirm-signout-btn"'), 'Missing Sign Out confirmation button');
assert.ok(files.account.includes('Sign Out Confirmation'), 'Missing Sign Out confirmation dialog title');
assert.ok(files.account.includes('data-testid="account-mobile-nav"'), 'Missing compact mobile quick navigation on /account');
assert.ok(files.account.includes('<CmsSupportCard'), 'Missing CMS support card on /account');
passedTests++;
console.log('PASS: Test 2\n');

// Test 3: Login, Register & OTP Mobile Overflow Fixes + CMS Branding
console.log('Test 3: Auth forms mobile overflow guard, autoComplete, and CMS siteName...');
assert.ok(files.login.includes('<Container size="sm"'), '/login must wrap card inside Container');
assert.ok(files.register.includes('<Container size="sm"'), '/register must wrap card inside Container');
assert.ok(files.loginForm.includes('size={1}') && files.loginForm.includes('min-w-0'), 'LoginForm mobile input needs size={1} and min-w-0');
assert.ok(files.registerForm.includes('size={1}') && files.registerForm.includes('min-w-0'), 'RegisterForm mobile input needs size={1} and min-w-0');
assert.ok(files.registerForm.includes('grid-cols-1 sm:grid-cols-2'), 'RegisterForm names should stack on 390px mobile');
assert.ok(files.loginForm.includes('autoComplete="tel-national"'), 'LoginForm mobile input should include tel-national autofill');
assert.ok(files.loginForm.includes('useStorefrontCms'), 'LoginForm should source siteName from CMS');
assert.ok(files.otpInput.includes('size={1}'), 'OtpInput digits must set size={1} for compact mobile layout');
passedTests++;
console.log('PASS: Test 3\n');

// Test 4: Wishlist Loader Contrast & Semantic Primary Alignment
console.log('Test 4: Wishlist button loader contrast & semantic-primary tokens...');
assert.ok(files.wishlist.includes('variant="white"'), 'Wishlist Move to Bag loader must use variant="white" on dark button');
assert.ok(files.wishlist.includes('text-semantic-primary'), 'Wishlist must use semantic-primary accent');
assert.ok(files.wishlist.includes('useStorefrontCms'), 'Wishlist copy should integrate CMS siteName');
passedTests++;
console.log('PASS: Test 4\n');

// Test 5: Order History & Order Detail Cleanup & CMS Support
console.log('Test 5: Order History & Detail valid Tailwind classes, semantic tokens & CMS support...');
assert.equal(/\b(pl-19|sm:h-18|sm:w-18)\b/.test(files.orders), false, 'Orders page should not use non-existent pl-19 or h-18 utilities');
assert.ok(files.orders.includes('<CmsSupportCard compact />'), 'Order History should show CMS support card');
assert.ok(files.orderDetail.includes('<CmsSupportCard compact />'), 'Order Detail should show CMS support card');
assert.ok(files.orderDetail.includes('text-semantic-primary'), 'Order Detail should use semantic-primary tokens');
passedTests++;
console.log('PASS: Test 5\n');

// Test 6: Middleware Auth Protection / Protected Route Prefix Sanity
console.log('Test 6: Protected route prefix verification in middleware & auth contracts...');
const middlewareContent = readSrc('middleware.ts');
assert.ok(middlewareContent.includes('PROTECTED_ROUTE_PREFIXES'), 'Middleware must preserve PROTECTED_ROUTE_PREFIXES enforcement');
passedTests++;
console.log('PASS: Test 6\n');

console.log(`\n========================================`);
console.log(`P12 Test Results: ${passedTests}/${totalTests} Passed (100%)`);
console.log(`========================================\n`);
