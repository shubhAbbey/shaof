# ATEEVRA — UTM Parameter Standardization & Promotional URL Naming Convention

**Document Status:** Phase A Standard (Configuration-Driven Taxonomy — Zero Hardcoded Channel Restrictions)  
**Date:** 2026-12-05

---

## 1. Objectives & Design Principles

1. Provide a single, unambiguous tagging standard for every external marketing link promoting ATEEVRA across paid ads, organic social, creators, affiliates, WhatsApp, email, search, and offline/QR campaigns.
2. Separate **UTM campaign dimensions** from **platform click identifiers** (`gclid`, `fbclid`, etc.).
3. Enforce clean normalization (`trim`, `lowercase`, whitespace/hyphen-safe snake/slug rules, bounded max length) without maintaining a rigid enum in application code—so new platforms, influencers, affiliates, and campaigns work immediately without deploys.
4. Preserve **existing query parameters and fragments** on promotional URLs while **prohibiting UTM injection on internal navigation links** (`<Header>`, `<MegaMenu>`, cards, breadcrumbs).

---

## 2. Standardized UTM Parameters

All 9 standardized UTM query parameters MUST be parsed by the ATEEVRA Attribution URL Parser:

| Parameter | Required? | Purpose | Naming Format | Example Values | Max Length |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `utm_source` | **Yes** (for campaign URLs) | Identifies advertiser, site, publication, creator, or referrer | `lowercase_underscore` | `google`, `instagram`, `facebook`, `youtube`, `whatsapp`, `newsletter`, `linkedin`, `vogue_india`, `inf_ananya_sharma` | `128` |
| `utm_medium` | **Yes** (for campaign URLs) | Identifies marketing channel category | `lowercase_underscore` | `cpc`, `paid_social`, `organic_social`, `paid_video`, `organic_video`, `messaging`, `email`, `influencer`, `affiliate`, `referral`, `display`, `qr_code` | `64` |
| `utm_campaign` | **Yes** (for campaign URLs) | Specific promotion, collection drop, or seasonal initiative | `lowercase_underscore` (year/month optional) | `festive_diwali_2026`, `winter_kurta_launch`, `saree_heritage_drop` | `128` |
| `utm_id` | Recommended | Unique immutable campaign ID matching ad manager / internal registry | `alphanumeric_underscore` | `camp_001`, `meta_2026_w48`, `gads_99412` | `64` |
| `utm_term` | Optional | Paid search keyword, audience segment, or targeting cohort | `lowercase_underscore` | `womens_silk_sarees`, `festive_kurtas_men`, `lookalike_1pct_buyers` | `128` |
| `utm_content` | Optional | Ad creative, reel/carousel/static variation, placement, or CTA test | `lowercase_underscore` | `reel_banarasi_01`, `carousel_kurta_v2`, `story_swipeup`, `footer_cta` | `128` |
| `utm_source_platform` | Optional (GA4 standard) | Buying/distribution platform distinct from publisher | `lowercase_underscore` | `meta`, `google_ads`, `dv360`, `whatsapp_business`, `klaviyo`, `internal_crm` | `64` |
| `utm_creative_format` | Optional (GA4 standard) | Ad creative asset type | `lowercase_underscore` | `video`, `reel`, `carousel`, `static_image`, `text_link`, `story` | `64` |
| `utm_marketing_tactic` | Optional (GA4 standard) | Funnel/bidding/targeting strategy | `lowercase_underscore` | `prospecting`, `retargeting`, `abandoned_cart`, `vip_retention`, `brand_awareness` | `64` |

### Partial UTM Handling Rule
If a URL includes only a subset (e.g., `?utm_source=whatsapp&utm_campaign=flash_sale` without `utm_medium`), it MUST still be accepted cleanly:
- Missing fields default to `null` (or inferred medium when paired with an ad click ID such as `gclid` -> inferred platform `'google_ads'`, stored cleanly without mutating the raw `utm_medium: null`).

---

## 3. Advertising Platform Click Identifiers (Stored Separately)

Ad click IDs MUST NOT overwrite or masquerade as `utm_*` parameters. Parse and store them in a structured `click_ids` object/column on session and attribution records:

| Query Parameter | Platform | Storage Field (`click_ids`) | Inferred Fallback Source/Medium *(ONLY when UTMs omitted)* |
| :--- | :--- | :--- | :--- |
| `gclid` | Google Ads Auto-Tagging | `click_ids.gclid` | `source: 'google'`, `medium: 'cpc'` (confidence: `inferred_click_id`) |
| `gbraid` | Google Ads iOS App-to-Web | `click_ids.gbraid` | `source: 'google'`, `medium: 'cpc'` |
| `wbraid` | Google Ads iOS Web-to-App | `click_ids.wbraid` | `source: 'google'`, `medium: 'cpc'` |
| `fbclid` | Meta (Facebook / Instagram) | `click_ids.fbclid` | `source: 'meta'`, `medium: 'social_click'` (note: Meta also adds `fbclid` to organic link clicks; keep raw `utm_*` authoritative when present) |
| `ttclid` | TikTok Ads | `click_ids.ttclid` | `source: 'tiktok'`, `medium: 'paid_social'` |
| `msclkid` | Microsoft / Bing Ads | `click_ids.msclkid` | `source: 'bing'`, `medium: 'cpc'` |
| `li_fat_id` | LinkedIn Ads | `click_ids.li_fat_id` | `source: 'linkedin'`, `medium: 'paid_social'` |
| `twclid` | X / Twitter Ads | `click_ids.twclid` | `source: 'twitter'`, `medium: 'paid_social'` |
| `ref` / `aff_id` | Partner / Affiliate Referral Code *(future-ready)* | `click_ids.ref` | `source: 'referral'`, `medium: 'referral'` |

---

## 4. Recommended Channel Taxonomy (Initial Extensible Baseline)

To guarantee consistent grouping across **GA4 Default Channel Groupings** and **ATEEVRA First-Party Acquisition Reports**, use this baseline mapping (new platforms/mediums require zero code deployments):

| Marketing Channel | `utm_source` | `utm_medium` | `utm_source_platform` *(Optional)* | Example `utm_campaign` |
| :--- | :--- | :--- | :--- | :--- |
| **Google Ads (Search/Shopping/PMax)** | `google` | `cpc` | `google_ads` | `search_silk_sarees_2026` |
| **Google Organic Search** | `google` *(referrer-derived)* | `organic` | `search` | `(none)` |
| **Instagram Paid Ads** | `instagram` | `paid_social` | `meta` | `festive_drop_oct26` |
| **Instagram Organic (Bio/Stories)** | `instagram` | `organic_social` | `instagram` | `bio_new_arrivals` |
| **Facebook Paid Ads** | `facebook` | `paid_social` | `meta` | `retargeting_dpa_kurtas` |
| **Facebook Organic** | `facebook` | `organic_social` | `facebook` | `community_post_nov26` |
| **LinkedIn Paid** | `linkedin` | `paid_social` | `linkedin_ads` | `brand_story_q4` |
| **YouTube Paid Video** | `youtube` | `paid_video` | `google_ads` | `heritage_film_preroll` |
| **YouTube Organic (Descriptions)** | `youtube` | `organic_video` | `youtube` | `styling_guide_ep04` |
| **WhatsApp Broadcast / Bot** | `whatsapp` | `messaging` | `whatsapp_business` | `vip_early_access_nov` |
| **Email Newsletter / Lifecycle** | `newsletter` | `email` | `email_crm` | `welcome_series_01` |
| **Influencer Campaigns** | `inf_<handle>` *(e.g. `inf_diya_kapoor`)* | `influencer` | `instagram` / `youtube` | `diwali_lookbook_2026` |
| **Affiliate Partners** | `aff_<partner>` *(e.g. `aff_cashkaro`)* | `affiliate` | `affiliate_network` | `q4_cashback_promo` |
| **External Blogs / PR** | `<domain>` *(e.g. `grazia_india`)* | `referral` | `editorial` | `ethnic_top10_feature` |
| **Print / Packaging QR / Events** | `offline_qr` | `qr_code` | `print` / `packaging` | `thankyou_card_10off` |

### Channel Classification Rules (Dynamic, Non-Hardcoded)
1. **Explicit UTM Match:** Normalize `utm_source` & `utm_medium` (lowercase, replace spaces/`-` with `_`, strip disallowed characters). Accept ANY non-empty value even if not listed in the table above.
2. **Channel Rollup Derivation (Presentation/Query Layer):** Map normalized `utm_medium` into human-readable channel buckets dynamically (`cpc|ppc|paid_search` -> Paid Search, `paid_social|paidsocial` -> Paid Social, `organic_social` -> Organic Social, `messaging|whatsapp` -> Messaging, `email` -> Email, `influencer` -> Influencer, `affiliate` -> Affiliate, `paid_video|organic_video` -> Video, `referral` -> Referral, else -> Other/Campaign) without rejecting unseen mediums.
3. **Referrer-Derived Organic & Referral Traffic:** When no UTMs or ad click IDs are present, classify search referrers (`google.*`, `bing.*`, `duckduckgo.*`, `yahoo.*`) as `(source: host_root, medium: 'organic')`, social referrers (`instagram.com`, `l.instagram.com`, `facebook.com`, `l.facebook.com`, `youtube.com`, `linkedin.com`, `t.co`, `wa.me`) as `(source: platform, medium: 'organic_social')`, and other external hosts (excluding `ateevra.com`, `ateevra.in`, `localhost`) as `(source: external_host, medium: 'referral')`.
4. **Direct Traffic:** No UTM, no ad click ID, and empty/self referrer -> `(source: '(direct)', medium: '(none)')`. Direct visits NEVER overwrite an existing non-direct attribution record.

---

## 5. URL Normalization, Validation & Internal Navigation Rules

1. **Public Route Targets Supported:**
   - Homepage: `https://ateevra.com/?utm_source=...`
   - Categories: `https://ateevra.com/category/women?utm_source=...`
   - Collections: `https://ateevra.com/collections/festive-edit?utm_source=...`
   - Brands: `https://ateevra.com/brand/virasat-heritage?utm_source=...`
   - Campaigns: `https://ateevra.com/campaign/summer-campaign-2026?utm_source=...`
   - Products: `https://ateevra.com/product/banarasi-art-silk-saree?utm_source=...`
   - CMS Pages & Sale PLP: `https://ateevra.com/pages/festive-kurtas-edit?...`, `https://ateevra.com/sale/all?...`, `https://ateevra.com/search?q=kurta&utm_source=...`
   - *(Caution: Avoid generating campaigns targeting `/products` or `/catalog`, which are missing App Router pages as audited in Phase A.)*
2. **Preserving Query Params, Encoding & Fragments:**
   - URL builder/parser MUST use standard `new URL(...)` / `URLSearchParams` so existing non-UTM query params (e.g., `?q=kurta&sort=price_asc`) and URL hash fragments (`#size-guide`) remain intact.
   - Duplicate UTM keys resolve to **last non-empty normalized value** (or first consistently — document rule cleanly: first valid non-empty parameter wins to prevent tail manipulation, unless overwritten intentionally by UTM builder).
3. **Strict Prohibition on Internal UTMs:**
   - Internal storefront links (`Header`, `MegaMenu`, `CategoryTiles`, `ProductCard`, breadcrumbs) MUST NEVER append `utm_*` parameters. Using `utm_*` internally breaks GA4 and first-party session attribution by overwriting the real external acquisition source with self-referrals.
4. **Sanitization Limits & Sensitive Parameter Redaction:**
   - Strip known PII/secret query parameters (`token`, `otp`, `email`, `phone`, `mobile`, `password`, `signature`, `razorpay_signature`) before saving `landing_url` or `referrer_url` in first-party database columns.
   - Strip `<`, `>`, `"`, `'`, scripts, and limit URL strings (`landing_url <= 2048` chars, `utm_* <= 128` chars).
