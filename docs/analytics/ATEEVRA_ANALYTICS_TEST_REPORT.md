# ATEEVRA — Marketing Attribution & Analytics Verification & Test Report (Phase G)

**Document Status:** Phase G Executed & Verified (Mocked GA4 Delivery; Live Postgres, Redis, Backend, Storefront, and Headless Chrome Verified)  
**Date:** 2026-12-05

---

## 1. Execution Summary & GA4 Verification Honesty Statement

| Suite / Check | Scope | Result | Notes |
| :--- | :--- | :--- | :--- |
| **`packages/types` (`npm test --workspace=packages/types`)** | Shared UTM parser, click IDs, Consent Mode v2 defaults, marketplace/commerce contracts | **`75 / 75` Passed** (`14` suites, `0` failed, `0` skipped) | Executed cleanly via Node test runner |
| **`apps/backend` (`npm test --workspace=apps/backend`)** | All commerce, marketplace, RBAC, MFA, OpenAPI (`137` ops), PostgreSQL attribution, GA4 outbox retry, and 30-day Excel `.xlsx` archive tests | **`480 / 480` Passed** (`129` suites, `0` failed, `0` skipped) | Runs live against `medusa_db` Postgres & Redis `:6379`; GA4 MP/Data API HTTP transport verified via mocked `fetchFn` |
| **`apps/storefront` Typecheck (`npx tsc -p apps/storefront/tsconfig.json --noEmit`)** | Strict TypeScript validation across Storefront & BFF | **Passed** (exit `0`) | Run cleanly after final edits |
| **`apps/storefront` Suite (`node apps/storefront/scripts/run-tests.mjs`)** | Regression P01–P16 + new P17 Consent Mode v2, UTM preservation, non-blocking hooks, Super Admin SSR guard, protected asset hashes | **`383 / 383` Passed** (`162` suites, `0` failed, `0` skipped) | Zero regressions to header, hero, catalog, checkout, Razorpay/COD, or protected logos/loader |
| **Live Full-Stack E2E (`verify_analytics_e2e.js`, Chrome CDP + `:9000` + `:1337` + `medusa_db`)** | Production Next.js build (`58` routes) + Cookie Consent Banner opt-in + cookie gating + `POST /api/analytics/consent` (`200`) + `POST /api/analytics/collect` (`200`) + `POST /api/leads` (`400` without consent / `201` with opt-in) + `/admin/analytics` unauth redirect (`307`) | **Passed** (exit `0`) | Live GA4 Measurement Protocol & GA4 Data API remain safely disabled until real `NEXT_PUBLIC_GA4_MEASUREMENT_ID`, `GA4_API_SECRET`, and `GA4_PROPERTY_ID` credentials are supplied |

---

## 2. Scenarios 1–20 Verification Matrix

| # | Scenario | Verification Layer & Test Source | Observed Result |
| :--- | :--- | :--- | :--- |
| 1 | Visitor arrives from Instagram campaign (`utm_source=instagram&utm_medium=paid_social&utm_campaign=winter_e2e_2026`) | Live Chrome E2E (`task-11193`) + Backend Postgres (`analytics.test.ts`) | **PASS** — Entry banner appears; zero persistent tracking cookies prior to consent; buffered in `sessionStorage` until Accept All, then persisted to `/store/analytics/collect` (`200`) |
| 2 | Visitor navigates to multiple PDP / Category / Collection pages & applies filters | Storefront unit contract (`run-tests.mjs` P17) + Chrome E2E (`task-11193`) | **PASS** — `InteractivePlpView` and `MobileSearchView` preserve incoming `utm_*` and ad click params on `replaceState`; `AnalyticsRouteTracker` tracks deduplicated `page_view` |
| 3 | Visitor refreshes page / returns with consent cookie | Chrome E2E (`task-11193`) + Consent Cookie GET (`200`) | **PASS** — `ateevra_consent`, `ateevra_vid`, and `ateevra_sid` cookies persist across navigation/reloads |
| 4 | Visitor registers (`POST /api/auth/otp/verify`) | Backend Postgres (`analytics.test.ts`) + Storefront hook contract (`run-tests.mjs` P17) | **PASS** — `AnalyticsEngine.linkCustomerRegistration` binds `first_touch_attribution_id` to `customer_id` and records `sign_up` event cleanly without PII |
| 5 | Returning customer attribution remains associated without overwriting first touch | Backend Postgres (`analytics.test.ts` #1/#2) | **PASS** — Repeat `ON CONFLICT (customer_id)` preserves original `first_touch_attribution_id` |
| 6 | Visitor creates cart & completes guest-to-customer merge | Backend Postgres (`analytics.test.ts` #2) + `api/cart/items` + `otp/verify` hooks | **PASS** — `linkCartAttribution` persists first/last-non-direct touch onto `mergedCartId` via `sourceCartId` |
| 7 | Visitor initiates checkout (`begin_checkout`, `add_shipping_info`, `add_payment_info`) | Storefront Checkout UI hooks (`apps/storefront/src/app/checkout/page.tsx`) | **PASS (Unit/Build Verified)** — Emits deduplicated `begin_checkout` + shipping/payment events when analytics consent is granted |
| 8 | Visitor completes Razorpay payment (`POST /api/checkout/verify`) | Backend Postgres (`analytics.test.ts` #2) + `CheckoutService.completeCart` | **PASS** — Authoritative server INR total persisted in `analytics_conversion_attributions` + queued atomically in `analytics_ga4_outbox` |
| 9 | Order stores correct first-touch, last non-direct, & conversion session IDs | Backend Postgres (`analytics.test.ts` #2) + `queryConversions` | **PASS** — Verified distinct FK/UUID columns on `analytics_conversion_attributions` |
| 10 | Returning visitor arrives via Google Ads (`gclid` + `utm_source=google`) after Instagram | Backend Postgres (`analytics.test.ts` #1) | **PASS** — `first_touch_attribution_id` stayed Instagram while `last_non_direct_attribution_id` updated to Google Ads |
| 11 | First-touch and last non-direct attribution remain distinguishable in reporting | Backend `queryConversions` / `queryCampaigns` + Super Admin `/admin/analytics` | **PASS** — Exposed side-by-side in Conversions UI & API |
| 12 | Direct visit does not overwrite existing non-direct attribution | Backend Postgres (`analytics.test.ts` #1) | **PASS** — Direct `/cart` visit creates `(direct)/(none)` session while leaving visitor `last_non_direct_attribution_id` on Google Ads |
| 13 | Partial UTM URL (`?utm_source=whatsapp&utm_campaign=flash_sale`) | `@ecom/types` (`analytics.test.ts`) | **PASS** — Parses valid params cleanly with `utm_medium: null` |
| 14 | Existing query parameters & fragments preserved (`?q=kurta&sort=newest#top`) | `@ecom/types` (`analytics.test.ts`) + `InteractivePlpView` | **PASS** — Preserves query string params and `#fragment` |
| 15 | Internal navigation never appends UTMs or mints synthetic campaigns | `@ecom/types` (`analytics.test.ts`) + self-referrer classification | **PASS** — Internal navigation classified as direct/same-session; zero UTM injection on internal `<Link>` elements |
| 16 | Payment webhooks do not duplicate purchase events | Backend Postgres (`analytics.test.ts` #2) | **PASS** — Duplicate `recordOrderConversion(orderId)` returns `recorded: false, outboxQueued: false`; unique `conversion_key` and `idempotency_key` enforced |
| 17 | COD order tracked cleanly at confirmed stage & updated on cancel | Backend Postgres (`analytics.test.ts` #3) + `cancel/route.ts` | **PASS** — COD inserts `conversion_status='cod_confirmed'`; cancellation transitions status to `'canceled'` |
| 18 | GA4 / analytics failures never interrupt checkout or order completion | Backend Outbox retry test (`503 -> 204` in `analytics.test.ts`) + async `void forwardOrderConversionNonBlocking` (`3500ms` timeout) | **PASS** — Failed Google HTTP response marks `FAILED_RETRY` with backoff and recovers cleanly to `SENT`; checkout returns synchronously without awaiting |
| 19 | Unauthorized users (unauth, customer, merchant) cannot access Super Admin analytics | Backend RBAC tests (`401`/`403` in `analytics.test.ts`) + Live Chrome/HTTP `/admin/analytics` (`307 -> /admin/login`) | **PASS** — Strictly enforces MFA Super Admin boundary; `merchant_user` rejected with `403` |
| 20 | Privacy opt-in & no PII leaked to GA4 or analytics APIs | Chrome E2E (`beforeOptInCookies: []`), HMAC `contact_hash` check (`analytics.test.ts`), P17 secret isolation check | **PASS** — Consent Mode v2 defaults all 4 signals to `'denied'`; emails hashed cleanly in leads; newsletter `marketingOptIn: false` rejected (`400`) |

**Bonus — 1-Month DB Retention & Zero-Data-Loss Excel `.xlsx` Archive Verification (`analytics.test.ts` #4):**
- Staged records older than 30 days cleanly into multi-sheet OOXML `.xlsx` (`PK` ZIP signature verified), rolled up aggregate metrics into `analytics_daily_rollups`, blocked `confirmPurgeArchiveBatch` BEFORE download (`DOWNLOAD_REQUIRED_BEFORE_PURGE`), verified SHA-256 checksum on download, and purged only stamped DB rows + temporary `.xlsx` staging file after confirmed download.
