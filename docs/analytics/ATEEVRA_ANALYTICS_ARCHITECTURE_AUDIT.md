# ATEEVRA — Marketing Attribution & Analytics Architecture Audit (Phase A / Phase Zero)

**Document Status:** Phase A Audit Deliverable (Verified Read-Only Inspection — Zero Code/DB Changes Applied)  
**Date:** 2026-12-05  
**Scope:** Full monorepo audit across `apps/storefront`, `apps/backend`, `apps/cms`, `packages/types`, `packages/config`, PostgreSQL (`medusa_db`, `strapi_db`), Redis, Nginx, and phase boundary documentation.

---

## 1. Executive Summary

ATEEVRA currently runs a well-structured three-app monorepo built on Next.js 14 App Router (`apps/storefront`), Medusa Commerce v2 (`apps/backend`), and Strapi v5 (`apps/cms`), backed by PostgreSQL 16 (`medusa_db`, `strapi_db`) and Redis 7. However, **zero analytics, marketing attribution, UTM capture, visitor/session tracking, consent management, lead capture endpoints, or Super Admin analytics dashboards exist anywhere in the codebase today.**

At the same time, several existing architectural behaviors—most notably URL query parameter stripping inside PLP/Search `window.history.replaceState` calls, a Redis fallback path inside `CheckoutService.completeCart`, Strapi `HeroSection` URL validation rules, and in-memory Super Admin user storage—directly constrain how first-party attribution and GA4 must be architected.

Furthermore, explicit phase governance exists across `ai-spec/MASTER-SPECIFICATION.md`, `MVP2_Marketplace_Phases/MVP2-MASTER-PLAN.md` (which defers `"customer behavioral analytics and funnel tracking"` to MVP-3 while scoping platform KPIs in `M2-17`), and `ATEEVRA_Customer_Portal_Design_MVP/`. Implementing marketing attribution cleanly requires respecting those boundaries without disrupting auth, checkout, payments, or multi-merchant isolation.

---

## 2. Existing System Architecture (Verified Against Code)

| Layer | Technology & Version | Responsibility | Data Stores & State |
| :--- | :--- | :--- | :--- |
| **Storefront + BFF** (`apps/storefront`) | Next.js `14.2.35` (`^14.2.24`), React, Tailwind | Public editorial & catalog SSR/CSR UI, Customer BFF (`/api/*`), Super Admin (`/admin/*`) & Merchant (`/merchant/*`) UIs + rewrites | HTTP-only cookies (`ecom_session_token`, `ecom_cart_id`, `ecom_admin_sess`, `ecom_merchant_sess`), Redis keys, `sessionStorage` (`ecom_admin_token`, `ecom_merchant_token`), `localStorage` (`ateevra_recent_searches`) |
| **Commerce Engine** (`apps/backend`) | Medusa v2 (`@medusajs/medusa ^2.19.0`), MikroORM + `pg` pool | Core commerce (`customer`, `cart`, `order`, `product`, `stock_location`), custom `wishlist` & `marketplace` modules, Razorpay/COD providers (unregistered in `medusa-config.ts`), Merchant & Super Admin governance APIs | PostgreSQL `medusa_db` + Redis (`127.0.0.1:6379`) for admin/merchant auth locks, rate limits, sessions |
| **Editorial CMS** (`apps/cms`) | Strapi v5 (`^5.52.1`), `pg` | Editorial landing `pages`, `navigations`, `global-setting`, Hero/Banner/Carousel/CTA dynamic zones & SEO component (`shared.seo`) | PostgreSQL `strapi_db` (`apps/cms/config/database.ts`), local uploads (`public/uploads/`) |
| **Shared Packages** | TypeScript (`@ecom/types`, `@ecom/config`) | Shared domain DTOs (`auth`, `commerce`, `cms`, `search`, `marketplace`), Indian validators, RBAC helpers, `validateRequiredEnv` | Compile-time & shared unit tests |
| **Edge / Infra** (`infrastructure/`) | Nginx + Docker Compose + Postgres 16 + Redis 7 | TLS termination, `/_next/static` caching, rate limiting (`/api/auth/otp/request`, `/api/`), raw-body pass-through for `/api/webhooks/razorpay` | Wait note: `Referrer-Policy "strict-origin-when-cross-origin"` set on storefront HTTPS server (`infrastructure/nginx/conf.d/ecom.conf`) |

---

## 3. Existing Analytics & Tracking Implementation

Inspections across `package.json` manifests, `.env*` templates, `apps/storefront/src/**`, `apps/backend/src/**`, `apps/cms/**`, and `packages/**` confirm:

1. **No Third-Party Analytics SDKs Installed:** `gtag.js`, Google Tag Manager, `@next/third-parties`, Meta Pixel, Microsoft Clarity, PostHog, Mixpanel, Segment, OpenTelemetry, or Sentry are absent from all `package.json` files and runtime source.
2. **No Environment Variables for Analytics:** `.env.example`, `.env.production`, `apps/storefront/.env.*`, `apps/backend/.env.*`, and `apps/storefront/src/config/env.ts` define zero `GA_*` / `GTM_*` / `ANALYTICS_*` variables.
3. **Only Structured SEO Exists:** Phase P16 added `apps/storefront/src/lib/seo.ts`, `apps/storefront/src/components/seo/json-ld.tsx` (`Organization`, `WebSite`, `CollectionPage`, `Product`, `BreadcrumbList`), `apps/storefront/src/app/robots.ts`, and `apps/storefront/src/app/sitemap.ts`.
4. **No Analytics or Audit Tables in PostgreSQL:** Database schemas contain commerce tables (`customer`, `cart`, `order`, `product`, `merchant`, `merchant_member`, `wishlist_item`, marketplace module links) and Strapi tables (`pages`, `navigations`, `global_settings`). Security/lifecycle audit entries exist only in stdout `[AUDIT]` logs, JSON metadata (`lifecycleHistory`, `moderationHistory`), and 500-entry in-memory ring buffers (`SuperAdminAuthEngine`, `MerchantAuthEngine`, `FulfillmentService`).

---

## 4. Verified Tracking Gaps & Technical Constraints

| Gap / Constraint | Actual Code Evidence | Impact on Analytics Architecture |
| :--- | :--- | :--- |
| **1. Query Parameter Stripping on Filter & Search** | `apps/storefront/src/components/plp/interactive-plp-view.tsx` (`syncUrlParams`) builds a fresh `new URLSearchParams()` containing only `q, brands, sizes, colors, price_min, price_max, in_stock, sale, sort` and executes `window.history.replaceState(...)`. `apps/storefront/src/components/search/mobile-search-view.tsx` replaces the URL with `/search?q=...` only. | Incoming `utm_*`, `gclid`, `fbclid`, etc. on `/category/*`, `/collections/*`, or `/search` are erased immediately once a shopper applies any filter/sort or mobile search query. **Mitigation:** Capture attribution synchronously on initial mount/middleware before any `replaceState`, or preserve tracking parameters until captured. |
| **2. No Anonymous Visitor ID or Consent Banner** | `apps/storefront/src/middleware.ts`, `apps/storefront/src/app/layout.tsx`, and `apps/storefront/src/lib/auth/session-service.ts` manage authenticated sessions (`ecom_session_token`) and carts (`ecom_cart_id`) only. Zero consent banner or `visitor_id` exists. | An anonymous visitor browsing before cart creation or login has no persistent cross-session identifier. Privacy rules (Section 11) require defining consent behavior before emitting GA4/advertising click tracking. |
| **3. Non-Functional Newsletter & Zero Enquiry/Lead Endpoints** | `apps/storefront/src/components/layout/footer.tsx` (lines 140–153) renders a newsletter email `<input>` + `<button type="button">Subscribe</button>` with no submit handler or API. Routes `/contact`, `/contact-us`, `/faq`, `/help` do not exist. | Lead attribution (`generate_lead`, `analytics_leads`, campaign-to-lead conversion) has no live form or backend table yet. Phase C/E must either wire a minimal lead/newsletter endpoint + Strapi/form surface or explicitly gate UI additions behind user approval. |
| **4. Dual Order Persistence (Medusa + Redis Fallback)** | `apps/storefront/src/lib/checkout/checkout-service.ts` (`completeCart`) attempts `POST /store/carts/{cartId}/complete` on Medusa, and if that fails, creates a fallback `OrderDto` (`order_${Date.now()}_...`) stored solely in Redis (`cart:completed_order:{cartId}`, `order:by_id:{id}`, `customer:orders:{customerId}`). | A strict Postgres foreign key from an analytics conversion table to Medusa's native `order.id` would fail whenever `completeCart` falls back to Redis. **Recommendation:** Store `order_id` as a nullable indexed `varchar` string reference alongside an authoritative `order_source` (`'medusa' | 'bff_redis'`) rather than a hard FK to `order(id)`. |
| **5. Unregistered Backend Payment Providers & Zero EventBus Subscribers** | `apps/backend/src/modules/payment/razorpay-provider.ts` and `cod-provider.ts` are not registered in `apps/backend/medusa-config.ts`. No `src/subscribers/*` or `src/workflows/*` exist; live Razorpay/COD orchestration runs inside `apps/storefront/src/app/api/checkout/*` and `api/webhooks/razorpay/route.ts`. | Attribution persistence for checkout initiation, payment verification, Razorpay webhook capture, and COD confirmation must hook into Storefront BFF lifecycle services (`CheckoutService`, `MedusaCartService`, `OtpService`) and write server-side into Postgres (`medusa_db`) or a dedicated Backend S2S analytics API—not assume native Medusa EventBus subscribers will fire. |
| **6. In-Memory Super Admin Storage & Admin SSR Auth Gap** | `apps/backend/src/modules/auth/super-admin-auth-engine.ts` stores `SuperAdminUser` accounts in an in-memory `Map` (`SuperAdminAuthEngine.users`) with sessions in Redis (`session:admin:*`). On the UI, `admin/inventory/page.tsx` and `admin/orders/page.tsx` omit `requireSuperAdminServerSession()` SSR checks (relying on `middleware.ts`). | New `/admin/analytics` routes and `/api/admin/analytics/*` endpoints must enforce BOTH `middleware.ts` + `requireSuperAdminServerSession()` on SSR pages AND backend `requireTenantAuth({ boundary: 'admin', requireMfa: true })` (or verified Super Admin cookie check in Storefront BFF) so merchants and customers cannot access restricted analytics. |
| **7. Strapi Hero URL Whitelist Edge Cases** | `apps/storefront/src/lib/hero-adapter.ts` (`validateCtaUrl`) preserves `?utm_*` query params on approved relative paths, but `APPROVED_INTERNAL_PREFIXES` omits `/policies`, `/wishlist`, `/trends`, `/help`, and `allowedExternalHosts` defaults to `[]` (rejecting all `https://` hero links). Sitemap (`apps/storefront/src/app/sitemap.ts`) strips `?` correctly. | Campaign CTAs in banners, category tiles, and hero slides already preserve UTM strings, except Hero external links or `/policies/*` links need prefix/host awareness if used in campaigns. |
| **8. Dead Navigation/Fallback Links** | References to `/products`, `/help`, `/catalog`, and `/sale?price=...` (where `src/app/sale/page.tsx` ignores query params) exist in `navigation.ts`, `page.tsx`, `sale/page.tsx`, `wishlist/page.tsx`, and `mobile-nav-drawer.tsx`. | Campaign managers using `/products` or `/sale?discount=50` would hit 404 or strip filter intent; canonical URLs (`/sale/all`, `/category/*`, `/collections/*`, `/campaign/*`) should be enforced in UTM URL validation/builder. |

---

## 5. Relevant Repository Files Inventory

### Storefront (`apps/storefront/src/`)
- `middleware.ts` — Intercepts `/api/*` CORS, `/admin/*` MFA auth, `/merchant/*` auth, and customer protected route redirects (`/account`, `/wishlist`, `/checkout`), preserving `${pathname}${search}` in `?redirect=`.
- `app/layout.tsx` & `components/layout/storefront-shell.tsx` — Root HTML shell, global providers (`AuthProvider`, `CartProvider`, `WishlistProvider`, `SearchProvider`), and admin/merchant layout exclusion.
- `app/page.tsx`, `app/category/[handle]/page.tsx`, `app/collections/[handle]/page.tsx`, `app/brand/[handle]/page.tsx`, `app/campaign/[slug]/page.tsx`, `app/sale/page.tsx`, `app/sale/all/page.tsx`, `app/trends/page.tsx`, `app/search/page.tsx`, `app/product/[handle]/page.tsx`, `app/pages/[slug]/page.tsx`, `app/policies/[slug]/page.tsx` — All public landing/browsing entrypoints.
- `components/plp/interactive-plp-view.tsx` & `components/search/mobile-search-view.tsx` — Query-param rewriting (`window.history.replaceState`).
- `components/pdp/pdp-view.tsx` & `components/home/*` — `view_item`, `add_to_cart`, `view_item_list`, `select_item` UI interaction hooks.
- `app/cart/page.tsx`, `app/checkout/page.tsx`, `app/checkout/success/page.tsx` — Cart/Checkout funnel UIs; `checkout/success` queries authoritative `/api/account/orders/[id]`.
- `app/api/auth/otp/verify/route.ts` & `app/api/auth/customer/register/route.ts` — Customer registration/login, cookie issuance (`ecom_session_token`), and `MedusaCartService.reconcileCartOnLogin`.
- `lib/cart/medusa-cart-service.ts` — Guest/customer cart lifecycle (`ecom_cart_id`, Redis `cart:customer:{customerId}`) and cart merge.
- `lib/checkout/checkout-service.ts`, `app/api/checkout/{initiate,verify,complete-cod}/route.ts`, `app/api/webhooks/razorpay/route.ts` — Authoritative server-side payment initiation, HMAC verification, webhook deduplication (`webhook:processed:{eventId}`), COD placement, and order creation (`cart:completed_order:{cartId}`).
- `app/admin/layout.tsx`, `components/layout/admin-header.tsx`, `lib/server-auth.ts` — Existing Super Admin navigation (`Merchant Review`, `Product Catalog`, `Moderation Queue`, `Inventory`, `Orders`).
- `next.config.mjs` — Rewrites `/admin/auth/:path*`, `/api/admin/marketplace/:path*`, `/merchant/auth/:path*`, `/api/merchant/:path*` directly to Medusa backend.

### Backend (`apps/backend/src/`)
- `medusa-config.ts` — PostgreSQL (`medusa_db`), Redis, registered modules (`wishlist`, `marketplace`).
- `api/store/customers/route.ts`, `sync/route.ts`, `orders/[id]/cancel/route.ts` — S2S customer persistence & order cancellation.
- `api/admin/marketplace/**` — Super Admin backend endpoints protected by `AUTHENTICATE = false` + `requireTenantAuth({ boundary: 'admin', requireMfa: true })`.
- `modules/marketplace/ownership-guard.ts` & `modules/auth/super-admin-auth-engine.ts` — RBAC enforcement & MFA-verified session checks.
- `api/middlewares/tenant-auth.ts` — Reusable boundary guard middleware.

### CMS (`apps/cms/`)
- `src/api/page/content-types/page/schema.json` — Landing/campaign/policy pages (`homepage`, `landing_page`, `sale_page`, `campaign_page`, `brand_content_page`, `policy_page`) with `shared.seo` and dynamic zones.
- `src/api/navigation/content-types/navigation/schema.json` & `src/api/global-setting/content-types/global-setting/schema.json` — Menus and global site settings (`defaultSeo`, `announcementLink`, etc.).
- `src/index.ts` — Bootstrap public permissions (`page`, `navigation`, missing `global-setting`) and auto-seeding.

---

## 6. Event Lifecycle & Recommended Integration Points

| Funnel Stage | Current Code Hook | Recommended Server-Side Attribution Action | Recommended Client GA4 Event |
| :--- | :--- | :--- | :--- |
| **Landing / Campaign Entry** | Next.js `middleware.ts` + client `<AttributionProvider />` **[PROPOSED]** | Capture `utm_*`, click IDs (`gclid`, `gbraid`, `wbraid`, `fbclid`, `ttclid`, `msclkid`), referrer host, landing path; issue/read HTTP-only/first-party `ateevra_vid` + `ateevra_sid` cookies and queue async `/api/analytics/collect` beacon (`session` + `marketing_attributions`) | `page_view` (consent-gated; deduplicated per route navigation) |
| **Listing / Product / Search** | `PlpView`, `PdpView`, `SearchResults` | Optionally emit batched page/item view events to `analytics_events` | `view_item_list`, `select_item`, `view_item`, `search` |
| **Lead / Newsletter / Enquiry** | Footer newsletter (`footer.tsx`) / Contact form **[PROPOSED — awaiting UI/scope approval]** | Persist `analytics_leads` row attached to `visitor_id`, `session_id`, `first_touch_attribution_id`, `last_touch_attribution_id`, resolved campaign | `generate_lead` |
| **Add / Remove / View Cart** | `POST /api/cart/items`, `DELETE /api/cart/items/[lineId]`, `app/cart/page.tsx` | Link `cart_id` (`ecom_cart_id`) to `visitor_id`, `session_id`, and current first/last non-direct touch in `analytics_cart_attributions` (surviving guest-to-login merge!) | `add_to_cart`, `remove_from_cart`, `view_cart` |
| **Registration / Login** | `POST /api/auth/otp/verify` (`type === 'register' | 'login'`) | Persist `analytics_customer_attributions` first-touch acquisition record once per `customer_id`; keep historical first-touch immutable; link `visitor_id` -> `customer_id` | `sign_up` (new customer) / `login` (returning) |
| **Checkout Initiation & Steps** | `POST /api/cart/address`, `POST /api/cart/shipping-methods`, `POST /api/checkout/initiate` | Record checkout session attribution snapshot on cart/conversion record and emit `checkout_started` event | `begin_checkout`, `add_shipping_info`, `add_payment_info` |
| **Prepaid Purchase (Razorpay)** | `CheckoutService.completeCart` triggered via `POST /api/checkout/verify` OR `POST /api/webhooks/razorpay` | **Single authoritative write** inside idempotent `completeCart` lock: write `analytics_conversion_attributions` (`conversion_type = 'order_paid'`) using authoritative cart/order INR totals + store `_ga` `ga_client_id`/`ga_session_id`; asynchronously dispatch GA4 Measurement Protocol `purchase` **or** return dedup flag so client fires once on `/checkout/success` (deduped by Redis key `ga4:purchase_sent:{orderId}`) | `purchase` (`transaction_id = order.id`, deduped) |
| **COD Order Confirmation & Cancellation** | `POST /api/checkout/complete-cod` & `POST /api/account/orders/[id]/cancel` | **Critical business rule:** Record `analytics_conversion_attributions` on COD confirmation (`conversion_status = 'cod_confirmed'`, distinct from prepaid `'paid'`), and update `conversion_status = 'canceled'` / `'refunded'` cleanly on cancellation/RTO/refund — keeping Postgres authoritative rather than letting GA4 inflation count canceled COD orders as net revenue. | `purchase` only after authoritative confirmed COD placement (with payment_type param = `'cod'`); optional server MP `refund` on cancel |

---

## 7. GA4 Capabilities vs. First-Party Database Matrix (Section 10 Gap Verification)

Verified against official Google Analytics 4 documentation for standard **free** properties (up to `50` event-scoped custom dimensions, `10` item-scoped custom dimensions, `25` parameters/event, `14`-month max user/event retention, `200,000` Data API tokens/day, `1M`/day batch BigQuery export cap):

| Business Question / Report | Available in Standard Free GA4? | Authoritative First-Party Postgres Required? | Architectural Reason |
| :--- | :--- | :--- | :--- |
| Active users, sessions, landing pages, session source/medium/campaign | **Yes** (Native GA4 reports + Data API v1 `runReport`) | **Recommended backup** | Subject to ad blockers, consent opt-outs, `(not set)` thresholding, and `14`-month event retention limit in Explore. |
| Exact `lead_id` -> `customer_id` -> `order_id` stitch & CRM lead attribution | **No** (PII forbidden in GA4; `user_id` only if set consistently across sessions) | **Yes (Required)** | Permanent `analytics_leads` + `customer_id` linkage cannot expose emails/phones to GA4. |
| Authoritative order-level campaign revenue (prepaid vs COD confirmed vs canceled/RTO) | **Partial** (`transaction_id` gross recorded at purchase; COD cancellations/RTOs and Razorpay webhook captures outside browser are missed/inflated unless MP refunds synced) | **Yes (Authoritative)** | Medusa/BFF Postgres order state is the single financial source of truth; prevents client-side revenue spoofing. |
| First-touch vs Last non-direct-touch comparison per order | **Partial** (GA4 Advertising Attribution Models compare channel models, not raw arbitrary custom first-touch campaign rows alongside order IDs without BigQuery SQL) | **Yes (Authoritative)** | First-party `analytics_conversion_attributions` stores `first_touch_attribution_id`, `last_non_direct_attribution_id`, and `session_attribution_id` cleanly on every conversion. |
| Razorpay payment failure vs retry vs webhook recovery attribution | **No** (Backend webhook & failed signature retries happen off-browser) | **Yes (Authoritative)** | Requires correlation with `/api/checkout/verify`, `/api/checkout/complete-cod`, and `/api/webhooks/razorpay`. |
| Multi-merchant / SKU net revenue by acquisition source | **Partial** (`item_id` revenue in GA4) | **Yes (Required)** | Joining marketplace `merchant` / `marketplace_merchant_product_product` links to campaign revenue is internal-only (and protected against merchant leakage). |
| Exportable raw conversion/attribution reports without BigQuery billing or 14-month purge | **Limited** (Daily BigQuery export capped at 1M events/day & requires GCP project setup; UI exports sampled/truncated) | **Yes** | Unlimited retention in `medusa_db` (subject to agreed retention policy) cleanly feeds Super Admin reports and Phase 2 CSV/Excel exports. |

---

## 8. Security Considerations & Risks

1. **Zero PII Leakage to GA4 or Analytics Beacons:** Never send customer mobile, email, address, street/pincode, password, OTP, Razorpay payment signature, or raw session tokens to `gtag` / Measurement Protocol / client analytics state. Identify returning authenticated shoppers in GA4 exclusively using an opaque hashed/surrogate `customer_id` (only when analytics consent permits).
2. **Untrusted Client Attribution Payloads:** Client beacons may send UTMs/landing URLs/client timestamps, **never** order totals, payment statuses, customer IDs, or discount eligibility. Attribution values must be validated against an allowlist schema, bounded in length (`<= 255` chars per param), stripped of sensitive query params (`token`, `otp`, `email`, `phone`, `signature`), and rejected cleanly on invalid control characters/XSS strings.
3. **Public Ingestion Rate Limiting & CSRF/Origin Checks:** `POST /api/analytics/collect` must be origin-checked, bot/prefetch filtered (`Next-Router-Prefetch`, `purpose: prefetch`, known crawlers), schema-validated (max batch size), and rate-limited in Redis before writing to Postgres.
4. **Strict RBAC for Super Admin Analytics:** Super Admin endpoints MUST require `requireTenantAuth({ boundary: 'admin', requireMfa: true })` on Medusa (and HTTP-only cookie + Bearer token + SSR `requireSuperAdminServerSession` in Next.js). Ordinary customers and merchants (`actorType === 'merchant_user'`) must receive `403 Forbidden`.
5. **Non-Blocking Failure Isolation:** Every analytics DB write, Redis cache write, and GA4 Measurement Protocol network call during checkout, login, or cart actions MUST execute asynchronously (`Promise` fire-and-forget after response or caught with strict timeout `<= 1500ms`) so an analytics outage can NEVER fail cart creation, login, Razorpay verification, COD placement, or webhook acknowledgment.
6. **MVC/Phase-Boundary Risks:** Note `MVP2_Marketplace_Phases/MVP2-MASTER-PLAN.md` marks `"customer behavioral analytics and funnel tracking"` as deferred to **MVP-3** while `M2-17` covers platform KPIs. Implementing **non-destructive foundation + attribution capture + Super Admin Analytics Overview/Acquisition views** requires explicit user confirmation at the Phase A Execution Gate below so team phase governance stays aligned.
