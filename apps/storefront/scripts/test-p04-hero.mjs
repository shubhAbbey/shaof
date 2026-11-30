import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  validateCtaUrl,
  adaptHeroSection,
  BRAND_EDITORIAL_TAGLINE,
  BRAND_EDITORIAL_COLOR,
  BRAND_EDITORIAL_SUBTITLE,
  BRAND_EDITORIAL_BADGE,
  BRAND_EDITORIAL_CTA_TEXT,
  BRAND_EDITORIAL_CTA_LINK,
} from '../src/lib/hero-adapter.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const baseDir = path.resolve(__dirname, '..');
const repoRoot = path.resolve(baseDir, '..', '..');

describe('P04 — Three-Column Hero & Campaign Carousel Implementation Tests', () => {
  // ==========================================================================
  // Tier 1: CMS Schema & Constraint Definitions
  // ==========================================================================
  describe('1. CMS Schema Definitions & Cardinality Constraints', () => {
    it('validates apps/cms/src/components/elements/hero-slide.json schema', () => {
      const filePath = path.join(
        repoRoot,
        'apps/cms/src/components/elements/hero-slide.json'
      );
      assert.ok(fs.existsSync(filePath), 'hero-slide.json must exist');
      const schema = JSON.parse(fs.readFileSync(filePath, 'utf8'));

      assert.equal(schema.collectionName, 'components_elements_hero_slides');
      assert.equal(schema.attributes.title.type, 'string');
      assert.equal(schema.attributes.title.required, true);
      assert.equal(schema.attributes.media.type, 'media');
      assert.deepEqual(schema.attributes.media.allowedTypes, ['images']);
      assert.equal(schema.attributes.mobileMedia.type, 'media');
      assert.deepEqual(schema.attributes.mobileMedia.allowedTypes, ['images']);
      assert.deepEqual(schema.attributes.textAlignment.enum, ['left', 'center', 'right']);
    });

    it('validates apps/cms/src/components/elements/hero-card.json schema', () => {
      const filePath = path.join(
        repoRoot,
        'apps/cms/src/components/elements/hero-card.json'
      );
      assert.ok(fs.existsSync(filePath), 'hero-card.json must exist');
      const schema = JSON.parse(fs.readFileSync(filePath, 'utf8'));

      assert.equal(schema.collectionName, 'components_elements_hero_cards');
      assert.equal(schema.attributes.title.type, 'string');
      assert.equal(schema.attributes.title.required, true);
      assert.equal(schema.attributes.media.type, 'media');
      assert.deepEqual(schema.attributes.media.allowedTypes, ['images']);
    });

    it('validates apps/cms/src/components/sections/hero.json additive schema', () => {
      const filePath = path.join(
        repoRoot,
        'apps/cms/src/components/sections/hero.json'
      );
      assert.ok(fs.existsSync(filePath), 'hero.json must exist');
      const schema = JSON.parse(fs.readFileSync(filePath, 'utf8'));

      assert.equal(schema.collectionName, 'components_sections_heroes');
      // Preserved legacy fields
      assert.equal(schema.attributes.title.type, 'string');
      assert.equal(schema.attributes.title.required, true);
      assert.deepEqual(schema.attributes.media.allowedTypes, ['images', 'videos']);

      // Additive P04 fields
      assert.equal(schema.attributes.layoutVariant.type, 'enumeration');
      assert.deepEqual(schema.attributes.layoutVariant.enum, ['single_banner', 'three_column']);
      assert.equal(schema.attributes.layoutVariant.default, 'single_banner');

      // Cardinality constraints (min: 0, max limits)
      assert.equal(schema.attributes.slides.type, 'component');
      assert.equal(schema.attributes.slides.component, 'elements.hero-slide');
      assert.equal(schema.attributes.slides.repeatable, true);
      assert.equal(schema.attributes.slides.min, 0);
      assert.equal(schema.attributes.slides.max, 5);

      assert.equal(schema.attributes.leftCards.type, 'component');
      assert.equal(schema.attributes.leftCards.component, 'elements.hero-card');
      assert.equal(schema.attributes.leftCards.min, 0);
      assert.equal(schema.attributes.leftCards.max, 3);

      assert.equal(schema.attributes.rightCards.type, 'component');
      assert.equal(schema.attributes.rightCards.component, 'elements.hero-card');
      assert.equal(schema.attributes.rightCards.min, 0);
      assert.equal(schema.attributes.rightCards.max, 3);
    });
  });

  // ==========================================================================
  // Tier 2: Defensive Adaptation Pipeline & Clamping Bounds
  // ==========================================================================
  describe('2. Defensive Adaptation Pipeline & Collection Clamping', () => {
    it('defensively clamps slides to a maximum of 5 and cards to a maximum of 3', () => {
      const rawSection = {
        id: 'hero-overflow',
        __component: 'sections.hero',
        title: 'Legacy Title',
        layoutVariant: 'three_column',
        slides: [
          { id: 1, title: 'Slide 1' },
          { id: 2, title: 'Slide 2' },
          { id: 3, title: 'Slide 3' },
          { id: 4, title: 'Slide 4' },
          { id: 5, title: 'Slide 5' },
          { id: 6, title: 'Slide 6 (Overflow)' },
          { id: 7, title: 'Slide 7 (Overflow)' },
        ],
        leftCards: [
          { id: 10, title: 'Left Card 1' },
          { id: 11, title: 'Left Card 2' },
          { id: 12, title: 'Left Card 3' },
          { id: 13, title: 'Left Card 4 (Overflow)' },
        ],
        rightCards: [
          { id: 20, title: 'Right Card 1' },
          { id: 21, title: 'Right Card 2' },
          { id: 22, title: 'Right Card 3' },
          { id: 23, title: 'Right Card 4 (Overflow)' },
          { id: 24, title: 'Right Card 5 (Overflow)' },
        ],
      };

      const adapted = adaptHeroSection(rawSection);
      assert.equal(adapted.slides.length, 5, 'Slides must be clamped to 5');
      assert.equal(adapted.slides[4].title, 'Slide 5');
      assert.equal(adapted.leftCards.length, 3, 'Left cards must be clamped to 3');
      assert.equal(adapted.rightCards.length, 3, 'Right cards must be clamped to 3');
      assert.equal(adapted.mode, 'modern_slides');
    });

    it('filters out invalid slide objects (missing/empty title) before clamping', () => {
      const rawSection = {
        id: 'hero-invalid-filtering',
        __component: 'sections.hero',
        title: 'Root Title',
        slides: [
          null,
          { id: 1, title: '' }, // empty title
          { id: 2, title: '   ' }, // whitespace title
          { id: 3, subtitle: 'Missing title' }, // missing title
          { id: 4, title: 'Valid Slide A' },
          { id: 5, title: 'Valid Slide B' },
        ],
      };

      const adapted = adaptHeroSection(rawSection);
      assert.equal(adapted.slides.length, 2);
      assert.equal(adapted.slides[0].title, 'Valid Slide A');
      assert.equal(adapted.slides[1].title, 'Valid Slide B');
      assert.equal(adapted.mode, 'modern_slides');
    });

    it('preserves relative sequence of valid slides (native order ASC)', () => {
      const rawSection = {
        id: 'hero-order',
        __component: 'sections.hero',
        title: 'Order Test',
        slides: [
          { id: 'c', title: 'Gamma Campaign' },
          { id: 'a', title: 'Alpha Campaign' },
          { id: 'b', title: 'Beta Campaign' },
        ],
      };

      const adapted = adaptHeroSection(rawSection);
      assert.equal(adapted.slides[0].title, 'Gamma Campaign');
      assert.equal(adapted.slides[1].title, 'Alpha Campaign');
      assert.equal(adapted.slides[2].title, 'Beta Campaign');
    });
  });

  // ==========================================================================
  // Tier 3: Precedence Hierarchy & Fallback System
  // ==========================================================================
  describe('3. Precedence Hierarchy & Fallback System', () => {
    it('Tier 1: Modern slides take absolute precedence over legacy root attributes', () => {
      const section = {
        id: 'hero-p1',
        __component: 'sections.hero',
        title: 'Legacy Root Title',
        subtitle: 'Legacy Root Subtitle',
        slides: [{ id: 'slide-1', title: 'Modern Slide 1' }],
      };

      const adapted = adaptHeroSection(section);
      assert.equal(adapted.mode, 'modern_slides');
      assert.equal(adapted.slides[0].title, 'Modern Slide 1');
    });

    it('Tier 2: Legacy root hero fallback triggers when modern slides collection is empty', () => {
      const section = {
        id: 'hero-p2',
        __component: 'sections.hero',
        title: 'Legacy Festive Spotlight',
        subtitle: 'Handcrafted kurtas and dresses',
        badgeText: 'SEASON HIGHLIGHT',
        ctaText: 'Shop Festive',
        ctaLink: '/category/women',
        slides: [], // 0 modern slides
      };

      const adapted = adaptHeroSection(section);
      assert.equal(adapted.mode, 'legacy_root');
      assert.equal(adapted.slides.length, 1);
      assert.equal(adapted.slides[0].title, 'Legacy Festive Spotlight');
      assert.equal(adapted.slides[0].badgeText, 'SEASON HIGHLIGHT');
      assert.equal(adapted.slides[0].ctaText, 'Shop Festive');
      assert.equal(adapted.slides[0].ctaLink, '/category/women');
    });

    it('Tier 3: Deterministic brand editorial fallback (#881337 "Made For Your Vibe") triggers when both slides and root fields are empty', () => {
      const section = {
        id: 'hero-empty',
        __component: 'sections.hero',
        title: '', // empty root title
        slides: [], // empty slides
      };

      const adapted = adaptHeroSection(section);
      assert.equal(adapted.mode, 'brand_editorial');
      assert.equal(adapted.slides.length, 1);
      assert.equal(adapted.slides[0].title, BRAND_EDITORIAL_TAGLINE);
      assert.equal(adapted.slides[0].title, 'Made For Your Vibe');
      assert.equal(adapted.slides[0].subtitle, BRAND_EDITORIAL_SUBTITLE);
      assert.equal(adapted.slides[0].badgeText, BRAND_EDITORIAL_BADGE);
      assert.equal(adapted.slides[0].ctaText, BRAND_EDITORIAL_CTA_TEXT);
      assert.equal(adapted.slides[0].ctaLink, BRAND_EDITORIAL_CTA_LINK);
      assert.equal(adapted.slides[0].isEditorialFallback, true);
      assert.equal(BRAND_EDITORIAL_COLOR, '#881337');
    });
  });

  // ==========================================================================
  // Tier 4: Navigation Safety & CTA Validation Policies
  // ==========================================================================
  describe('4. Navigation Safety & CTA Allowlisting Policies', () => {
    it('approves valid internal relative routes', () => {
      assert.equal(validateCtaUrl('/category/women').isValid, true);
      assert.equal(validateCtaUrl('/products/streetwear-hoodie').isValid, true);
      assert.equal(validateCtaUrl('/collection/summer-2026').isValid, true);
      assert.equal(validateCtaUrl('/brand/ateevra').isValid, true);
      assert.equal(validateCtaUrl('/cart').isValid, true);
      assert.equal(validateCtaUrl('/checkout').isValid, true);
      assert.equal(validateCtaUrl('/search?q=oversized').isValid, true);
      assert.equal(validateCtaUrl('/').isValid, true);
    });

    it('strictly blocks protocol-relative URLs (e.g. "//malicious.com")', () => {
      const res = validateCtaUrl('//malicious.com/phishing');
      assert.equal(res.isValid, false);
      assert.equal(res.href, null);
    });

    it('strictly blocks fragment-only URLs ("#")', () => {
      const res = validateCtaUrl('#');
      assert.equal(res.isValid, false);
      assert.equal(res.href, null);
    });

    it('fails closed when external allowlist is empty (default state)', () => {
      const res = validateCtaUrl('https://trusted-partner.com/campaign', []);
      assert.equal(res.isValid, false);
      assert.equal(res.href, null);
    });

    it('approves external destination only when hostname exactly matches allowlist', () => {
      const allowlist = ['partner.ateevra.com', 'campaigns.ateevra.in'];
      const validRes = validateCtaUrl('https://partner.ateevra.com/sale', allowlist);
      assert.equal(validRes.isValid, true);
      assert.equal(validRes.isExternal, true);
      assert.equal(validRes.href, 'https://partner.ateevra.com/sale');

      const unlistedRes = validateCtaUrl('https://untrusted.com/sale', allowlist);
      assert.equal(unlistedRes.isValid, false);
      assert.equal(unlistedRes.href, null);
    });

    it('strictly rejects hostname suffix-matching bypass attempts', () => {
      const allowlist = ['partner.com'];
      // An attacker controlling "evil-partner.com" or "partner.com.attacker.org"
      assert.equal(validateCtaUrl('https://evil-partner.com', allowlist).isValid, false);
      assert.equal(validateCtaUrl('https://partner.com.attacker.org', allowlist).isValid, false);
    });

    it('rejects insecure protocols (http, javascript, mailto)', () => {
      assert.equal(validateCtaUrl('http://insecure-site.com').isValid, false);
      assert.equal(validateCtaUrl('javascript:alert(1)').isValid, false);
      assert.equal(validateCtaUrl('mailto:support@ateevra.com').isValid, false);
    });
  });

  // ==========================================================================
  // Tier 5: Three-Column Spatial Layout & Stability Contract
  // ==========================================================================
  describe('5. Three-Column Spatial Layout & Grid Stability', () => {
    it('validates 3/6/3 grid allocation and spatial classes in three_column mode', () => {
      const heroTsx = fs.readFileSync(
        path.join(baseDir, 'src/components/sections/hero-section.tsx'),
        'utf8'
      );

      // Verify grid configuration
      assert.ok(
        heroTsx.includes('lg:grid-cols-12'),
        'Hero section must declare a 12-column grid on desktop'
      );
      assert.ok(
        heroTsx.includes('lg:col-span-3'),
        'Left and right flanking stacks must occupy 3 columns on desktop'
      );
      assert.ok(
        heroTsx.includes('lg:col-span-6'),
        'Central hero must occupy 6 columns on desktop'
      );

      // Verify mobile/tablet isolation (hidden below 1024px)
      assert.ok(
        heroTsx.includes('hidden lg:flex lg:col-span-3'),
        'Flanking card stacks must be hidden on tablet and mobile via hidden lg:flex'
      );

      // Verify empty spacer presence to guarantee center hero does not expand
      assert.ok(
        heroTsx.includes('data-testid="hero-left-empty-spacer"'),
        'Left stack must render structural spacer when empty to preserve 3-column space'
      );
      assert.ok(
        heroTsx.includes('data-testid="hero-right-empty-spacer"'),
        'Right stack must render structural spacer when empty to preserve 3-column space'
      );
    });

    it('validates carousel WAI-ARIA accessibility semantics and controls', () => {
      const heroTsx = fs.readFileSync(
        path.join(baseDir, 'src/components/sections/hero-section.tsx'),
        'utf8'
      );

      assert.ok(
        heroTsx.includes('role="region"'),
        'Carousel container must declare role="region"'
      );
      assert.ok(
        heroTsx.includes('aria-roledescription="carousel"'),
        'Carousel must declare aria-roledescription="carousel"'
      );
      assert.ok(
        heroTsx.includes('aria-roledescription="slide"'),
        'Individual slides must declare aria-roledescription="slide"'
      );
      assert.ok(
        heroTsx.includes('role="toolbar"'),
        'Controls must declare role="toolbar"'
      );
      assert.ok(
        heroTsx.includes('aria-live="polite"'),
        'Carousel must include polite live announcement region'
      );
      assert.ok(
        heroTsx.includes('prefers-reduced-motion: reduce'),
        'Carousel must honor prefers-reduced-motion media query'
      );
      assert.ok(
        heroTsx.includes('document.addEventListener(\'visibilitychange\''),
        'Carousel must handle tab visibility changes'
      );
    });

    it('validates that carousel controls are omitted when totalSlides <= 1', () => {
      const heroTsx = fs.readFileSync(
        path.join(baseDir, 'src/components/sections/hero-section.tsx'),
        'utf8'
      );

      assert.ok(
        heroTsx.includes('{totalSlides > 1 && ('),
        'Controls toolbar must be omitted when totalSlides is 0 or 1'
      );
    });

    it('validates offline fallback fixture in page.tsx provides 3-column layout with 3 cards per side', () => {
      const pageTsx = fs.readFileSync(
        path.join(baseDir, 'src/app/page.tsx'),
        'utf8'
      );

      assert.ok(
        pageTsx.includes("layoutVariant: 'three_column'"),
        'Default hero fallback must declare three_column layoutVariant'
      );
      assert.ok(
        pageTsx.includes('left-card-1') && pageTsx.includes('left-card-2') && pageTsx.includes('left-card-3'),
        'Default hero fallback must provide 3 left campaign cards'
      );
      assert.ok(
        pageTsx.includes('right-card-1') && pageTsx.includes('right-card-2') && pageTsx.includes('right-card-3'),
        'Default hero fallback must provide 3 right campaign cards'
      );
      assert.ok(
        pageTsx.includes('THE FESTIVE EDIT'),
        'Default hero fallback must provide central Festive Edit slide matching visual reference'
      );
    });
  });
});
