# ATEEVRA — Google Analytics 4 (GA4) Integration Architecture

**Document Status:** Phase A Design Specification (Not Yet Live — Requires `NEXT_PUBLIC_GA4_MEASUREMENT_ID` & `GA4_API_SECRET` Credentials)  
**Date:** 2026-12-05

---

## 1. Strategic Architecture: Free GA4 + First-Party Parity

ATEEVRA uses **Google Analytics 4 (Standard Free Property)** alongside ATEEVRA's PostgreSQL-backed first-party attribution system:
- **Client-side Tagging (`gtag.js`):** Direct lightweight script integration via Next.js `<Script strategy="afterInteractive" />` — avoids unnecessary Tag Manager runtime bloat unless future multi-pixel container governance is explicitly requested.
- **Server-side Measurement Protocol (MP):** Selective server-to-server dispatch ONLY for authoritative business-critical conversions (`purchase`, optional `refund`, `generate_lead`) when browser delivery cannot be trusted alone, stitched using client `_ga` `client_id` + `session_id` and protected by strict Redis deduplication.
- **Reporting (`GA4 Data API v1` — Read Only):** Optional Super Admin supplementary traffic/user acquisition widgets reading GA4 sessions/active users/sources under free standard property quotas.

---

## 2. Standard Free GA4 Property Capabilities & Constraints

Verified against official Google Analytics 4 documentation for standard (non-360) **free** properties:

| Capability | Standard Free GA4 Limit | Impact on ATEEVRA Design |
| :--- | :--- | :--- |
| **Event Parameters per Event** | Up to **25** custom/standard params per event (vs 100 in GA360) | Keep event payloads focused; store rich multi-touch attribution arrays in first-party Postgres rather than stuffing `page_view` params. |
| **Event-Scoped Custom Dimensions** | **50** per property | Reserve selectively (`attribution_model`, `payment_method`, `visitor_type`, `utm_source_platform`, etc.) — do NOT burn slots on high-cardinality IDs (`cart_id`, `visitor_id` are fine only up to cardinality limits; avoid registering raw `order_id` as custom dimension when `transaction_id` is native!). |
| **User-Scoped Custom Dimensions** | **25** per property | Map `first_touch_source`, `first_touch_medium`, `first_touch_campaign`, `customer_tier` sparingly. |
| **Item-Scoped Custom Dimensions** | **10** per property | Map `merchant_handle` / `fabric` / `product_type` safely using non-PII slugs cleanly. |
| **Data Retention Window** | **2 months default** (max **14 months** free) | Admin setting MUST be raised from 2 months to **14 months** upon property setup. Historical analysis beyond 14 months relies on first-party Postgres (and optional free-tier BigQuery export). |
| **BigQuery Export (Free Tier Link)** | **1,000,000 events/day** batch export limit (free pipeline link; GCP storage free tier 10 GB / 1 TB queries) | Well above current launch scale; streaming export has no row cap but incurs ~$0.05/GB GCP streaming fee. |
| **GA4 Data API v1 Reporting Quotas** | **200,000 core tokens/day** & **200,000 realtime tokens/day** (`40,000/hr`, `14,000/hr/project`, `10` concurrent requests) | Cache Super Admin GA4 summary responses in Redis (`ttl: 300s–900s`) so admin refreshes never exhaust Data API tokens. |
| **Google Signals / Audiences / Ecommerce** | Included **free** in standard GA4 properties | Zero paid GA360 license required. |

---

## 3. Consent, Privacy & Strict No-PII Policy

1. **Google Consent Mode v2 Defaults:** Initialize `gtag('consent', 'default', ...)` cleanly before `gtag('config', ...)`. Configure `ad_storage`, `ad_user_data`, `ad_personalization`, and `analytics_storage` according to approved privacy policy decision *(pending Execution Gate decision)*.
2. **Never Send PII to GA4:** Strictly strip and block `email`, `phone`, `mobile`, `firstName`, `lastName`, street address, pincode, OTP codes, JWT/session tokens, and Razorpay signatures from `gtag(...)` and Measurement Protocol payloads.
3. **Never Enable GA4 Auto-PageView Without Control:** Set `send_page_view: false` inside `gtag('config', id, { send_page_view: false })` and emit explicit `page_view` inside a single Next.js `usePathname()`/`useSearchParams()` listener wrapped in a ref guard (`lastTrackedUrlRef`) to eliminate duplicate Next.js App Router / React StrictMode page views.

---

## 4. Client-Side Event Map & Payload Specification

Currency is always `'INR'` (matching `CurrencyCode = 'INR'` in `packages/types/src/index.ts`), and item payloads normalize from `ProductCardDto` / `ProductDetailDto` / `CartItemDto`:

| Trigger Event | GA4 Event Name | Trigger Location (`apps/storefront`) | Key Required Parameters |
| :--- | :--- | :--- | :--- |
| Route transition | `page_view` | `AnalyticsProvider` (App Router pathname + stripped safe search) | `page_location`, `page_path`, `page_title`, `ateevra_visitor_id`, `ateevra_session_id` |
| Category / Collection / Search render | `view_item_list` | `PlpView`, `SearchResults`, `HomepageProductFeed` | `item_list_id`, `item_list_name`, `items[]` (capped batch <= 20 visible items) |
| Product card click | `select_item` | `ProductCard` | `item_list_id`, `item_list_name`, `items: [item]` |
| Product detail load | `view_item` | `PdpView` (`id`-keyed guard against re-fire on image switch) | `currency: 'INR'`, `value`, `items: [item]` |
| Search submission | `search` | `SearchBar`, `MobileSearchView` | `search_term` (sanitized query, no phone/email regex match) |
| Add to cart | `add_to_cart` | `CartContext.addItem` (after HTTP `200` from `/api/cart/items`) | `currency: 'INR'`, `value`, `items: [addedItem]` |
| Remove from cart | `remove_from_cart` | `CartContext.removeItem` (after HTTP `200`) | `currency: 'INR'`, `value`, `items: [removedItem]` |
| View bag | `view_cart` | `app/cart/page.tsx` (once cart loads) | `currency: 'INR'`, `value`, `items[]` |
| Begin checkout | `begin_checkout` | `app/checkout/page.tsx` (once checkout initializes) | `currency: 'INR'`, `value`, `coupon`, `items[]` |
| Save shipping address/method | `add_shipping_info` | `CheckoutService` client callback after `/api/cart/shipping-methods` | `currency: 'INR'`, `value`, `shipping_tier`, `items[]` |
| Select payment method | `add_payment_info` | Checkout submit before `/api/checkout/initiate` or `complete-cod` | `currency: 'INR'`, `value`, `payment_type` (`'razorpay' | 'cod'`), `items[]` |
| Auth completion | `sign_up` / `login` | `app/login/page.tsx` / `app/register/page.tsx` on `/api/auth/otp/verify` success | `method: 'mobile_otp'` (`sign_up` vs `login` determined by `isNewCustomer` flag) |
| Enquiry / Newsletter submit | `generate_lead` | Future lead / newsletter handlers (Phase C/E) | `lead_type`, `currency: 'INR'`, `value: 0` |

---

## 5. Server-Side GA4 Measurement Protocol & Deduplication Strategy

### Why Measurement Protocol Is Selective & Server-Authoritative
Client-side `purchase` on `/checkout/success` fails when mobile shoppers close their browser mid-Razorpay redirect or use ad blockers; meanwhile webhook/verification retries (`POST /api/checkout/verify` + `POST /api/webhooks/razorpay`) would cause **double counting** if sent unguarded.

### Exact Hybrid Ownership Rule (Zero Double Counting)
1. Store the shopper's browser GA4 identifiers (`ga_client_id` parsed from `_ga` cookie and `ga_session_id` parsed from `_ga_<CONTAINER_ID>` cookie) alongside first-party `visitor_id` / `session_id` into `analytics_sessions` and `analytics_cart_attributions`.
2. **Authoritative Server Purchase Dispatch:** Inside `CheckoutService.completeCart(...)` (for BOTH Razorpay verified/webhook orders and confirmed COD orders — NEVER on pending/unpaid states!):
   - Acquire Redis lock / atomic set-if-not-exists guard: `SET analytics:ga4:purchase_sent:{orderId} 1 EX 2592000 NX` (`30d` TTL).
   - ONLY when `NX` succeeds AND server-side consent allows analytics:
     - Dispatch `POST https://www.google-analytics.com/mp/collect?measurement_id=${GA4_MEASUREMENT_ID}&api_secret=${GA4_API_SECRET}` **asynchronously (non-blocking, timeout <= 1500ms)**.
     - Payload includes `client_id`, optional non-PII `user_id` (`customer.id`), and event `purchase` with:
       - `transaction_id: order.id` (matches Medusa/BFF authoritative order ID)
       - `currency: 'INR'`
       - `value: order.total` (authoritative server INR amount, NEVER client-submitted)
       - `shipping: order.shippingTotal`, `tax: order.taxTotal`, `payment_type: isCod ? 'cod' : 'razorpay'`
       - `session_id` (digits-only `^\d+$` from `_ga_*` cookie) and `engagement_time_msec: 100`
   - Do **NOT** fire a second browser `gtag('event', 'purchase')` on `/checkout/success` when Measurement Protocol is enabled & succeeded — OR if MP is disabled/unconfigured, fire browser `purchase` strictly once per `order.id` using `localStorage`/`sessionStorage` + DB flag guard, passing identical `transaction_id: order.id`.

```mermaid
sequenceDiagram
    participant B as "Browser (gtag.js)"
    participant BFF as "Next.js Checkout BFF"
    participant R as "Redis (Deduplication)"
    participant DB as "Postgres (medusa_db)"
    participant MP as "GA4 Measurement Protocol"

    B->>BFF: "POST /api/checkout/verify OR /complete-cod"
    Note over B,BFF: "Forwards _ga client_id & _ga_* session_id via session cookie/DB"
    BFF->>BFF: "Verify Razorpay HMAC / COD Cart Readiness"
    BFF->>DB: "Persist Conversion Attribution (authoritative INR total)"
    BFF->>R: "SET analytics:ga4:purchase_sent:{orderId} EX 30d NX"
    alt "Lock acquired AND consent granted AND GA4 creds configured"
        BFF-->>MP: "Async Non-Blocking POST /mp/collect (purchase + transaction_id)"
    else "Already sent (webhook retry) OR no consent OR offline"
        BFF-->>B: "Skip duplicate GA4 MP dispatch cleanly"
    end
```

---

## 6. GA4 Data API v1 Reporting Design (Super Admin Supplement)

When `GA4_PROPERTY_ID` and Google Service Account JSON credentials (`GA4_CLIENT_EMAIL`, `GA4_PRIVATE_KEY`) are configured server-side in `apps/backend` (or Next.js admin BFF):
- Never expose Google Service Account credentials to client components.
- Expose a cached read-only endpoint (`GET /admin/analytics/ga4-summary`) gated by Super Admin MFA (`requireTenantAuth({ boundary: 'admin', requireMfa: true })`).
- Batch report queries (`runReport`) to stay well under the `200,000` daily token quota using `Redis` cache (`analytics:ga4:report:{dateRange}:{hash}`, `TTL = 600s`).
- Metrics fetched: `activeUsers`, `newUsers`, `sessions`, `screenPageViews`, `ecommercePurchases`, `purchaseRevenue` segmented by `sessionSource`, `sessionMedium`, `sessionCampaignName`, `landingPagePlusQueryString`, and `deviceCategory`.

---

## 7. Required GA4 Environment Variables

| Variable | Scope | Sensitive? | Purpose |
| :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_GA4_MEASUREMENT_ID` | Storefront Client + Server (`G-XXXXXXXXXX`) | No (Public) | Enables `gtag.js` script & specifies target MP property |
| `GA4_API_SECRET` | Server Only (`apps/storefront` / `apps/backend`) | **Yes (Secret)** | Authorizes Measurement Protocol `POST /mp/collect` calls |
| `GA4_PROPERTY_ID` | Server Only (Super Admin Reporting) | Internal ID | Target property ID (`properties/123456789`) for GA4 Data API |
| `GA4_SERVICE_ACCOUNT_EMAIL` | Server Only | **Yes** | Google Cloud Service Account `Viewer` email for Data API |
| `GA4_SERVICE_ACCOUNT_PRIVATE_KEY` | Server Only | **Yes (Secret)** | PEM private key for signing JWT assertions cleanly |
| `ANALYTICS_MP_ENABLED` | Server Only (`true` / `false`) | Config Flag | Toggles Measurement Protocol event forwarding safely |
