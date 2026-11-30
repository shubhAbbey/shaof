const fs = require('fs');
const html = fs.readFileSync('scratch/live_check.html', 'utf8');

const audit = {
  hero_three_column_section: html.includes('data-testid="hero-three-column-section"'),
  hero_single_banner_section: html.includes('data-testid="hero-single-banner-section"'),
  hero_layout_variant_attr: (html.match(/data-layout-variant="([^"]+)"/) || [])[1],
  hero_left_stack: html.includes('data-testid="hero-left-stack"'),
  hero_left_cards_count: (html.match(/data-testid="hero-card-left-\d+"/g) || []).length,
  hero_center_column: html.includes('data-testid="hero-center-column"'),
  hero_center_h1: (html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1]?.trim(),
  hero_right_stack: html.includes('data-testid="hero-right-stack"'),
  hero_right_cards_count: (html.match(/data-testid="hero-card-right-\d+"/g) || []).length,
  circular_category_rail: html.includes('rounded-full border-2 border-brand-100'),
  category_snap_scroll: html.includes('overflow-x-auto no-scrollbar snap-x'),
  benefit_strip_section_in_dom: html.includes('data-testid="benefit-strip-section"'),
  countdown_timer_in_dom: html.includes('data-testid="countdown-timer"'),
  category_filter_tabs_in_dom: html.includes('data-testid="category-filter-tabs"'),
  product_cards_count: (html.match(/data-testid="product-card/g) || []).length,
  product_empty_states_count: (html.match(/Curated collection is being updated/g) || []).length,
  announcement_bar_text: (html.match(/<span>(Welcome to ATEEVRA — Made For Your Vibe)<\/span>/) || [])[1],
  unapproved_999_in_announcement: html.includes('Limited Offer</span><span>Free Express')
};

console.log(JSON.stringify(audit, null, 2));
