const fs = require('fs');
const html = fs.readFileSync('scratch/live_localhost_3000.html', 'utf8');

const audit = {};

// 1. Announcement bar
audit['1_announcement_bar'] = {
  present: html.includes('announcement-bar') || html.includes('role="region"') || html.includes('Express Shipping') || html.includes('Cash on Delivery'),
  snippet: (html.match(/<aside[^>]*aria-label="Announcement"[\s\S]*?<\/aside>/i) || html.match(/<div[^>]*announcement[\s\S]*?<\/div>/i) || ['Not found'])[0].slice(0, 300),
  claims: []
};
['Free Express Shipping', 'Free shipping', '₹999', 'Cash on Delivery', '100% Authentic', 'Returns'].forEach(c => {
  if (html.includes(c)) audit['1_announcement_bar'].claims.push(c);
});

// 2. Customer portal header
audit['2_header'] = {
  present: html.includes('<header') || html.includes('data-testid="header"'),
  hasLogo: html.includes('ateevra-logo') || html.includes('Ateevra') || html.includes('ATEEVRA'),
  hasSearch: html.includes('search') || html.includes('Search'),
  hasWishlist: html.includes('wishlist') || html.includes('Wishlist'),
  hasAccount: html.includes('account') || html.includes('Account'),
  hasCart: html.includes('cart') || html.includes('Cart')
};

// 3. Desktop navigation & Category navigation
audit['3_navigation'] = {
  hasNav: html.includes('<nav'),
  hasMegaMenu: html.includes('mega-menu') || html.includes('data-testid="mega-menu"'),
  categoriesFound: ['Women', 'Men', 'Curve', 'Festive', 'Sale'].filter(c => html.includes(c))
};

// 4. Three-column campaign hero
audit['4_three_column_hero'] = {
  testidThreeCol: html.includes('data-testid="hero-three-column-section"'),
  testidSingleBanner: html.includes('data-testid="hero-single-banner-section"'),
  layoutVariantAttr: (html.match(/data-layout-variant="([^"]+)"/) || [])[1] || 'none',
  renderedLayout: html.includes('data-testid="hero-three-column-section"') ? 'three_column' : (html.includes('data-testid="hero-single-banner-section"') ? 'single_banner' : 'unknown')
};

// 5. Left campaign cards
audit['5_left_campaign_cards'] = {
  leftStackTestid: html.includes('data-testid="hero-left-stack"'),
  leftCard0Testid: html.includes('data-testid="hero-card-left-0"'),
  leftSpacerTestid: html.includes('data-testid="hero-left-empty-spacer"'),
  count: (html.match(/data-testid="hero-card-left-\d+"/g) || []).length
};

// 6. Central hero slider
audit['6_central_hero_slider'] = {
  centerColTestid: html.includes('data-testid="hero-center-column"'),
  carouselControls: html.includes('aria-label="Carousel controls"'),
  playPauseBtn: html.includes('aria-label="Pause automatic slide rotation"') || html.includes('aria-label="Start automatic slide rotation"'),
  prevNextChevrons: html.includes('aria-label="Previous slide"'),
  title: (html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1]?.trim()
};

// 7. Right campaign cards
audit['7_right_campaign_cards'] = {
  rightStackTestid: html.includes('data-testid="hero-right-stack"'),
  rightCard0Testid: html.includes('data-testid="hero-card-right-0"'),
  rightSpacerTestid: html.includes('data-testid="hero-right-empty-spacer"'),
  count: (html.match(/data-testid="hero-card-right-\d+"/g) || []).length
};

// 8. Circular category rail
audit['8_circular_category_rail'] = {
  hasCircularAvatar: html.includes('rounded-full aspect-square') || html.includes('rounded-full'),
  hasSnapScroll: html.includes('snap-x') && html.includes('overflow-x-auto'),
  layoutVariant: (html.match(/data-layout="([^"]+)"/) || html.match(/data-layout-variant="([^"]+)"/) || [])[1] || 'unspecified',
  categoryTilesSnippet: (html.match(/<section[^>]*category[^>]*>[\s\S]*?<\/section>/i) || html.match(/Explore by Category[\s\S]*?<\/section>/i) || ['Not found'])[0].slice(0, 400)
};

// 9. Policy benefit strip
audit['9_benefit_strip'] = {
  present: html.includes('data-testid="benefit-strip-section"') || html.includes('benefit-strip'),
  policyClaimsFound: [
    'Free Express Delivery',
    '7-Day Doorstep Returns',
    '100% Authentic Handpicked Apparel',
    'Secure Payments & Cash on Delivery'
  ].filter(c => html.includes(c))
};

// 10. Limited-time deals and countdown
audit['10_countdown_deals'] = {
  saleBannerPresent: html.includes('Mega Season Finale Sale'),
  countdownTimerPresent: html.includes('data-testid="countdown-timer"') || html.includes('role="timer"'),
  countdownSnippet: (html.match(/role="timer"[\s\S]*?<\/div>/i) || ['Not found'])[0]
};

// 11. New Arrivals
audit['11_new_arrivals'] = {
  present: html.includes('Trending New Arrivals') || html.includes('New Arrivals'),
  heading: (html.match(/<h2[^>]*>([\s\S]*?New Arrivals[\s\S]*?)<\/h2>/i) || [])[1]?.trim()
};

// 12. Category filter tabs
audit['12_category_filter_tabs'] = {
  tablistPresent: html.includes('role="tablist"') || html.includes('data-testid="category-filter-tabs"'),
  tabsFound: (html.match(/role="tab"[^>]*>([\s\S]*?)<\/button>/gi) || []).map(t => t.replace(/<[^>]+>/g, '').trim())
};

// 13. Product cards
audit['13_product_cards'] = {
  productCardTestidCount: (html.match(/data-testid="product-card/g) || []).length,
  aspectRatio34: html.includes('aspect-[3/4]') || html.includes('aspect-[3\\/4]'),
  hasWishlistHeart: html.includes('aria-label="Add to wishlist"') || html.includes('aria-label="Remove from wishlist"'),
  inrPricingFound: (html.match(/₹[\d,]+/g) || []).slice(0, 5)
};

// 14. Product grids
audit['14_product_grids'] = {
  gridCols4: html.includes('lg:grid-cols-4'),
  gridCols2Mobile: html.includes('grid-cols-2')
};

// 15. Best Sellers, Trending and collection sections
audit['15_collections'] = {
  curatedFestiveEdit: html.includes('Curated Festive Edit'),
  linenSilkCapsule: html.includes('The Linen & Silk Capsule'),
  exploreAllCollections: html.includes('Explore All Collections')
};

// 16. Collection carousels
audit['16_collection_carousel'] = {
  hasCarousel: html.includes('data-testid="collection-carousel"') || html.includes('Curated Festive Edit'),
  carouselItemsCount: (html.match(/data-testid="carousel-item/g) || []).length
};

// 17. Promotional banners & editorial
audit['17_promotional_cta'] = {
  hasLinenSilkCapsule: html.includes('The Linen & Silk Capsule'),
  hasLimitedEditionBadge: html.includes('LIMITED EDITION')
};

// 18. Footer
audit['18_footer'] = {
  hasFooter: html.includes('<footer') || html.includes('data-testid="footer"'),
  copyrightPresent: html.includes('Ateevra') && (html.includes('All rights reserved') || html.includes('2026'))
};

console.log(JSON.stringify(audit, null, 2));
