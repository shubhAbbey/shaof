# ATEEVRA — Marketing Attribution & Analytics Implementation Roadmap (Phases A–G)

**Document Status:** Phase A Deliverable (Implementation Blocked Until Execution Gate Sign-Off)  
**Date:** 2026-12-05

---

## 1. Visual Architecture & Data Flow Diagrams

### 1.1 End-to-End Attribution Flow

```mermaid
flowchart TD
    EXT["External Campaign URL with utm_* / gclid / fbclid"] --> MW["Next.js Middleware & Client AttributionCapture"]
    MW --> PARSE["Normalized UTM & Click ID Parser (strips PII, preserves non-UTM params)"]
    PARSE -->|"Creates or validates cookies"| COOK["First-Party Cookies: ateevra_vid (365d), ateevra_sid (30m)"]
    PARSE -->|"Async non-blocking POST"| COLL["Storefront / Backend /api/analytics/collect"]
    COLL -->|"Checks bot filter, rate limit & consent"| DB[(Postgres medusa_db: visitors, sessions, attributions)]
    COOK -->|"Preserved across SPA nav, PLP replaceState & auth"| FUN["Browse -> Register/Login -> Cart -> Checkout"]
    FUN -->|"Server BFF hooks (OTP verify, Cart, CompleteCart, Razorpay Webhook)"| CONV["Server-Side Conversion & Customer Binder"]
    CONV -->|"Idempotent transaction lock"| DB
```

### 1.2 Ecommerce Event & Hybrid GA4 Flow

```mermaid
flowchart LR
    UI["Storefront UI Components (PdpView, PlpView, Cart, Checkout)"] -->|"If analytics consent granted"| GTAG["Client gtag.js (send_page_view: false)"]
    UI -->|"Non-blocking batched beacon"| BFF["/api/analytics/collect"]
    PAY["CheckoutService.completeCart (Verify / Webhook / COD)"] -->|"Authoritative INR total + Redis NX lock"| DBCONV["analytics_conversion_attributions"]
    PAY -->|"Async server-to-server if MP configured"| MP["GA4 Measurement Protocol (/mp/collect)"]
    BFF --> PG[(analytics_events / sessions)]
```

### 1.3 Super Admin Analytics Dashboard Architecture

```mermaid
flowchart TD
    ADMIN["Super Admin Browser (/admin/analytics/*)"] -->|"HTTP-only ecom_admin_sess + Bearer + MFA"| MW["Next.js middleware.ts + requireSuperAdminServerSession"]
    MW --> PROXY["Next.js Rewrite /api/admin/marketplace/analytics/*"]
    PROXY --> AUTH["Medusa requireTenantAuth (boundary: 'admin', requireMfa: true)"]
    AUTH --> AGG["Backend Analytics Aggregation Service"]
    AGG -->|"Read queries (cached short TTL in Redis)"| PG[(Postgres medusa_db)]
    AGG -->|"Optional GA4 Data API v1 (Redis cached 10m)"| GA4["Google Analytics Data API"]
```

---

## 2. Phase-by-Phase Implementation Plan (Phases A–G)

| Phase | Feature | Technical Implementation | Repository Modules | Database Changes | Dependencies | Acceptance Criteria | Est. Complexity | Risks | MVP Phase 2 Relationship |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Phase A** *(Complete)* | Repository Audit & Architecture Design | Read-only audit across storefront, backend, CMS, Postgres/Redis, env, and phase boundaries; author 6 `docs/analytics/*` specs. | `docs/analytics/*` | None (read-only) | Approval of Execution Gate decisions | All 6 Phase A docs complete, grounded in real code paths, zero invented files/metrics | Medium | Governance overlap between `MVP-2` & `MVP-3` resolved via user sign-off | Establishes clean extension contracts |
| **Phase B** | UTM Foundation & First-Party Capture | Create shared `@ecom/types` attribution schemas & URL parser; Next.js `AnalyticsProvider` + cookie manager (`ateevra_vid`, `ateevra_sid`); fix PLP/Search `replaceState` query-param stripping; respect consent state. | `packages/types/src/analytics.ts` *(NEW)*, `apps/storefront/src/lib/analytics/*` *(NEW)*, `apps/storefront/src/middleware.ts`, `interactive-plp-view.tsx`, `mobile-search-view.tsx`, `layout.tsx`, `hero-adapter.ts` | Read/write `analytics_visitors`, `analytics_sessions`, `marketing_attributions` (or via Phase E migration first) | Database migration from Phase E ready before persisting; consent policy confirmed | UTMs + click IDs parsed cleanly, surviving navigation/refresh/filters; internal links never inject UTMs; direct traffic preserves existing non-direct attribution | Medium | Ad blockers or iOS ITP limiting JS cookies; solved by HTTP cookie + server collect | Supports custom attribution windows later without re-architecture |
| **Phase C** | Commerce Attribution (Customer, Cart, Lead, Checkout, Order, Razorpay & COD) | Attach `visitor_id`/`session_id` cookies server-side inside `POST /api/auth/otp/verify`, `MedusaCartService` (create & login merge), `CheckoutService` (`initiatePayment`, `completeCart` for Razorpay verify, webhook & COD), and order cancellation updates. Wire footer newsletter/lead capture if approved. | `apps/storefront/src/app/api/auth/otp/verify/route.ts`, `lib/cart/medusa-cart-service.ts`, `lib/checkout/checkout-service.ts`, `app/api/checkout/*`, `app/api/webhooks/razorpay/route.ts`, `app/api/account/orders/[id]/cancel/route.ts` | Writes to `analytics_customer_attributions`, `analytics_cart_attributions`, `analytics_conversion_attributions`, `analytics_leads` | Phase B + Phase E DB tables | Authoritative server INR totals persisted once per order; webhook + verify idempotent; COD tracked cleanly & updated on cancel; visitor -> customer -> order stitch 100% intact | High | Must never slow down or block Razorpay webhooks or checkout completion; all writes non-blocking/fail-safe | Stores `line_items_summary` JSON for future merchant-level ROI |
| **Phase D** | GA4 Client + Server Integration & Data API Reader | Install lightweight consent-aware `gtag.js` wrapper (`send_page_view: false`); emit ecommerce events (`view_item_list`..`add_payment_info`, `search`, `sign_up`, `login`); wire Redis-deduped Measurement Protocol `purchase` in `CheckoutService.completeCart` (zero double counting); add cached GA4 Data API client in backend. | `apps/storefront/src/components/analytics/ga4-script.tsx` *(NEW)*, `src/lib/analytics/ga4-client.ts` *(NEW)*, `src/lib/analytics/ga4-mp.ts` *(NEW)*, `apps/backend/src/modules/analytics/ga4-data-api.ts` *(NEW)* | None (uses Redis key `analytics:ga4:purchase_sent:{orderId}` + Postgres `ga_client_id`/`ga_session_id`) | Valid `NEXT_PUBLIC_GA4_MEASUREMENT_ID`, `GA4_API_SECRET` (& optional `GA4_PROPERTY_ID` + SA creds) | Zero duplicate SPA `page_view`; zero duplicate `purchase` across verify + webhook; zero PII sent to Google; checkout continues if Google endpoints fail | Medium | Unconfigured credentials block live GA4 test verification (guarded cleanly as no-op until set) | Same Property feeds future BigQuery SQL / Looker pipelines |
| **Phase E** | First-Party Analytics Pipeline & Migration | Create SQL migrations for `analytics_*` & `marketing_*` tables in `medusa_db`; build backend analytics ingest/query module; expose `POST /api/analytics/collect` (rate-limited, bot-filtered, schema-validated); wire Redis batching/async handling. | `apps/backend/src/modules/analytics/*` *(NEW)*, SQL migration file *(NEW)*, `apps/storefront/src/app/api/analytics/collect/route.ts` *(NEW)* | Create all 9 analytics/attribution tables + indexes cleanly | Postgres `medusa_db` writable cleanly | Zero N+1 queries; malformed/malicious payloads rejected cleanly; collection works gracefully if analytics DB unavailable | High | High write volume from bots if not filtered early in middleware/collect | Schema natively holds `ad_spend_inr` & custom reports for Phase 2 |
| **Phase F** | Super Admin Analytics Dashboard | Add `Analytics` nav item in `AdminHeader` (fixing `requireSuperAdminServerSession` consistency across admin SSR pages); build MFA-protected backend `/admin/marketplace/analytics/*` endpoints + Overview, Traffic Acquisition, Campaign Performance, Landing Pages, Leads & Conversions UI tabs (honestly showing "Ad spend unavailable" where cost not entered). | `apps/storefront/src/components/layout/admin-header.tsx`, `apps/storefront/src/app/admin/analytics/**` *(NEW)*, `apps/backend/src/api/admin/marketplace/analytics/**` *(NEW)* | Read-only SQL aggregations with Redis caching (`TTL 60–300s`) | Phase C & E + Super Admin MFA session intact | Super Admin MFA sees real DB metrics; merchants & customers get `403`/`redirect`; zero fabricated revenue/spend; cleanly reconciles against `order` counts | High | Exposing admin endpoint without strict `requireTenantAuth` MFA guard would leak cross-merchant revenue | MVP Phase 2 adds saved views, campaign CRUD builder, spend imports & CSV export on top of same endpoints |
| **Phase G** | Comprehensive Testing & Production Verification | Implement unit, integration, API security, deduplication, and Playwright/Chrome E2E tests covering Scenarios 1–20; complete live GA4 DebugView verification once creds provided; publish final `ATEEVRA_ANALYTICS_TEST_REPORT.md`. | `apps/storefront/scripts/run-tests.mjs`, `apps/backend/src/**`, `docs/analytics/ATEEVRA_ANALYTICS_TEST_REPORT.md` | Test DB cleanup/isolation cleanly handled | Phases B–F implemented; valid GA4 creds for live check | All 20 test scenarios pass, `tsc --noEmit`, `next build`, and existing commerce regression tests remain 100% green | Medium | Requires test DB + Redis + optional test GA4 credentials | Baseline regression pack for all future analytics changes |

---

## 3. Proposed API Endpoint Inventory (Phase B–F)

| Method & Path | Owner App | Auth & Security | Purpose |
| :--- | :--- | :--- | :--- |
| `POST /api/analytics/collect` | Storefront BFF (or proxied to Backend S2S) | Origin/Referer check, bot filter, Zod schema validation, Redis IP rate limit | Records client entry attribution, page/product/search events, and consent flags safely |
| `POST /api/leads` *(Proposed — requires approval)* | Storefront BFF | Rate limit, email/phone normalization, CSRF origin check | Captures newsletter/enquiry submissions with `first_touch` & `last_non_direct` attribution |
| `GET /admin/marketplace/analytics/overview` | Medusa Backend (`rewritten via /api/admin/marketplace/...`) | `requireTenantAuth({ boundary: 'admin', requireMfa: true })` | Visitors, sessions, new vs returning customers, leads, prepaid vs COD orders, gross revenue, AOV |
| `GET /admin/marketplace/analytics/acquisition` | Medusa Backend | Same Super Admin MFA guard | Breakdown by `source`, `medium`, `campaign`, `platform`, `content`, `tactic`, device |
| `GET /admin/marketplace/analytics/campaigns` | Medusa Backend | Same Super Admin MFA guard | Campaign-level funnel metrics (`visitors -> leads -> ATC -> checkout -> orders -> revenue`) + Spend/ROAS when present |
| `GET /admin/marketplace/analytics/landing-pages` | Medusa Backend | Same Super Admin MFA guard | Entry page performance identifying high-traffic / low-converting pages |
| `GET /admin/marketplace/analytics/conversions` | Medusa Backend | Same Super Admin MFA guard | Order-level & lead-level first-touch vs last-non-direct comparison (sanitized — no sensitive secrets) |
| `GET /admin/marketplace/analytics/ga4-summary` | Medusa Backend | Same Super Admin MFA guard | Optional cached read-only summary from GA4 Data API v1 when credentials configured |

---

## 4. Environment Variable Requirements (No Secrets Added Yet)

| App / Scope | Variable Name | Required? | Purpose |
| :--- | :--- | :--- | :--- |
| **Storefront Client (`NEXT_PUBLIC_*`)** | `NEXT_PUBLIC_GA4_MEASUREMENT_ID` | Optional (GA4 only) | Enables browser `gtag.js` (`G-XXXXXXXXXX`) |
| **Storefront Client** | `NEXT_PUBLIC_ANALYTICS_ENABLED` | Recommended (`true`/`false`) | Clean kill-switch for browser attribution beacons |
| **Storefront Server Only** | `GA4_API_SECRET` | Optional (MP only) | Measurement Protocol secret (never `NEXT_PUBLIC_`) |
| **Storefront / Backend Server** | `ANALYTICS_ATTRIBUTION_SALT` | Required in Prod | HMAC/salt for opaque lead contact hashes or signed attribution cookies |
| **Backend Server Only** | `GA4_PROPERTY_ID`, `GA4_SERVICE_ACCOUNT_EMAIL`, `GA4_SERVICE_ACCOUNT_PRIVATE_KEY` | Optional (GA4 Reporting) | Read-only GA4 Data API v1 access for Super Admin supplement |
| **Backend / Storefront Server** | `ANALYTICS_FIRST_TOUCH_WINDOW_DAYS` *(default `90`)*, `ANALYTICS_LAST_TOUCH_WINDOW_DAYS` *(default `30`)* | Optional | Configurable attribution lookback windows |

---

## 5. Deployment & Migration Plan

1. Apply additive SQL migration to `medusa_db` (creating `analytics_*` and `marketing_*` tables and indexes idempotently with `CREATE TABLE IF NOT EXISTS` / `CREATE INDEX IF NOT EXISTS`). Zero destructive changes to existing Medusa or Strapi tables.
2. Deploy `packages/types` build (`npm run build --workspace=packages/types`).
3. Deploy `apps/backend` with `analytics` module registered, Super Admin MFA analytics routes, and existing health checks green.
4. Set environment variables cleanly in Storefront/Backend `.env` / secrets store, raise GA4 Data Retention setting from `2` to `14` months in Google Analytics Admin UI, and deploy `apps/storefront` (`next build`).
5. Verify `/api/health`, non-regression across checkout/Razorpay/COD, and Super Admin `/admin/analytics` RBAC protection (`403` for non-admin).

---

## 6. EXECUTION GATE — Approved Architecture Decisions (2026-12-05)

All Phase A Execution Gate items are **APPROVED** and locked into implementation order (`Migration First -> Types & UTM/Consent -> Backend Module & Outbox -> Storefront Commerce & Leads -> GA4 -> Super Admin Dashboard & Excel Archive -> Phase G Verification`):

1. **MVP Scope:** Approved controlled Phases B–F (`Overview`, `Traffic Acquisition`, `Campaign Performance`, `Landing Pages`, `Conversions & Leads`, `1-Month Archive Exports`) with [MVP2-MASTER-PLAN.md](file:///C:/Users/Shubham/OneDrive/Desktop/ecom_mvp/MVP2_Marketplace_Phases/MVP2-MASTER-PLAN.md) updated via Governance Addendum; advanced dashboards, saved reports, campaign CRUD, UTM generator UI, custom attribution models, spend imports, and scheduled reports remain deferred to future MVP Phase 2.
2. **PostgreSQL Migration & 1-Month Archive:** Approved additive `analytics_*` and `marketing_*` tables inside `medusa_db` (preserving soft `varchar` order/cart/customer IDs and zero edits to Medusa core tables or `strapi_db`). Raw granular rows > 30 days roll up into `analytics_daily_rollups`, stage into verified multi-sheet `.xlsx` archive batches (`analytics_archive_batches`), download via Super Admin MFA, and purge only after confirmed download.
3. **Consent & Privacy (DPDP-Aligned Opt-In):** Explicit Cookie Consent Banner + Google Consent Mode v2 (`analytics_storage`, `ad_storage`, `ad_user_data`, `ad_personalization` all `denied` by default); separate analytics vs marketing preferences; accept/reject/customize/withdraw support; persistent analytics cookies & GA4 disabled until granted. Legal/DPDP review recommended prior to production rollout.
4. **GA4 Credentials & Outbox Reliability:** Implemented behind env flags (`NEXT_PUBLIC_GA4_MEASUREMENT_ID`, `GA4_API_SECRET`, `GA4_PROPERTY_ID`, `GA4_SERVICE_ACCOUNT_EMAIL`, `GA4_SERVICE_ACCOUNT_PRIVATE_KEY`, `ANALYTICS_MP_ENABLED`). Server purchase tracking uses durable PostgreSQL transactional outbox (`analytics_ga4_outbox`) with unique `idempotency_key` + retries alongside defined single-event browser dedup ownership.
5. **Lead Capture:** Wire `POST /api/leads` + `analytics_leads` attribution + existing footer newsletter explicit opt-in consent without creating `/contact` or `/enquiry` UI routes and keeping newsletter vs sales leads separate.
