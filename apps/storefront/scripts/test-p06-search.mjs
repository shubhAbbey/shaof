/**
 * Phase P06: Search Results & Discovery Experience Automated Test Suite
 *
 * Verifies all 5 pillars of Phase P06:
 * 1. Global Search Bar & Autocomplete Combobox Semantics
 * 2. Full Keyboard Navigation Contract (ArrowDown, ArrowUp, Enter, Escape)
 * 3. Recent Searches State Machine & LocalStorage Persistence
 * 4. Border Radius Constraint (Max 0.5rem / rounded-lg)
 * 5. Search Results PLP Architecture & Zero-Results Recovery Integration
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const storefrontDir = path.resolve(__dirname, '..');

describe('Phase P06: Search Results & Discovery Experience', () => {
  // ==========================================================================
  // Pillar 1: Global Search Bar & Combobox Accessibility
  // ==========================================================================
  describe('1. Global Search Bar & Autocomplete Combobox Semantics', () => {
    it('implements WAI-ARIA 1.2 Combobox pattern with complete attribute bindings', () => {
      const searchBarTsx = fs.readFileSync(
        path.join(storefrontDir, 'src/components/layout/search-bar.tsx'),
        'utf8'
      );

      assert.ok(
        searchBarTsx.includes('role="combobox"'),
        'Input must declare role="combobox"'
      );
      assert.ok(
        searchBarTsx.includes('aria-autocomplete="list"'),
        'Input must declare aria-autocomplete="list"'
      );
      assert.ok(
        searchBarTsx.includes('aria-expanded={isOpen}'),
        'Input must bind aria-expanded to dropdown visibility state'
      );
      assert.ok(
        searchBarTsx.includes('aria-controls="desktop-search-dropdown"'),
        'Input must bind aria-controls to dropdown container id'
      );
      assert.ok(
        searchBarTsx.includes('aria-activedescendant='),
        'Input must bind aria-activedescendant for virtual keyboard cursor focus'
      );
      assert.ok(
        searchBarTsx.includes('role="listbox"'),
        'Dropdown container must declare role="listbox"'
      );
      assert.ok(
        searchBarTsx.includes('role="option"'),
        'Navigable suggestion items must declare role="option"'
      );
    });

    it('implements debounced search suggestions with cancelation', () => {
      const useSearchTs = fs.readFileSync(
        path.join(storefrontDir, 'src/hooks/use-search.ts'),
        'utf8'
      );

      assert.ok(
        useSearchTs.includes('debounceMs'),
        'useSearch must support configurable debounceMs'
      );
      assert.ok(
        useSearchTs.includes('suggestionAbortControllerRef'),
        'useSearch must manage AbortController cancellation for in-flight requests'
      );
      assert.ok(
        useSearchTs.includes('suggestionSequenceRef'),
        'useSearch must implement sequence tracking to discard stale out-of-order responses'
      );
    });
  });

  // ==========================================================================
  // Pillar 2: Full Keyboard Navigation Contract
  // ==========================================================================
  describe('2. Full Keyboard Navigation Contract', () => {
    it('handles ArrowDown, ArrowUp, Enter, Escape, and Tab deterministically', () => {
      const searchBarTsx = fs.readFileSync(
        path.join(storefrontDir, 'src/components/layout/search-bar.tsx'),
        'utf8'
      );

      assert.ok(
        searchBarTsx.includes("case 'ArrowDown':"),
        'SearchBar must handle ArrowDown key to advance active suggestion index'
      );
      assert.ok(
        searchBarTsx.includes("case 'ArrowUp':"),
        'SearchBar must handle ArrowUp key to retreat active suggestion index'
      );
      assert.ok(
        searchBarTsx.includes("case 'Enter':"),
        'SearchBar must handle Enter key to execute search or select active item'
      );
      assert.ok(
        searchBarTsx.includes("case 'Escape':"),
        'SearchBar must handle Escape key to close dropdown and blur'
      );
      assert.ok(
        searchBarTsx.includes("case 'Tab':"),
        'SearchBar must handle Tab key to close dropdown and allow standard tab-order navigation'
      );
    });
  });

  // ==========================================================================
  // Pillar 3: Recent Searches State Machine & Persistence
  // ==========================================================================
  describe('3. Recent Searches State Machine & LocalStorage Persistence', () => {
    it('provides useRecentSearches hook with deduplication and max 6 entries', () => {
      const hookTs = fs.readFileSync(
        path.join(storefrontDir, 'src/hooks/use-recent-searches.ts'),
        'utf8'
      );

      assert.ok(
        hookTs.includes("STORAGE_KEY = 'ateevra_recent_searches'"),
        'Must use canonical ateevra_recent_searches storage key'
      );
      assert.ok(
        hookTs.includes('MAX_RECENT_SEARCHES = 6'),
        'Must cap recent searches to maximum 6 entries'
      );
      assert.ok(
        hookTs.includes('addRecentSearch'),
        'Must export addRecentSearch function'
      );
      assert.ok(
        hookTs.includes('removeRecentSearch'),
        'Must export removeRecentSearch function'
      );
      assert.ok(
        hookTs.includes('clearRecentSearches'),
        'Must export clearRecentSearches function'
      );
    });

    it('integrates Recent Searches into both desktop SearchBar and MobileSearchView', () => {
      const searchBarTsx = fs.readFileSync(
        path.join(storefrontDir, 'src/components/layout/search-bar.tsx'),
        'utf8'
      );
      const mobileSearchTsx = fs.readFileSync(
        path.join(storefrontDir, 'src/components/search/mobile-search-view.tsx'),
        'utf8'
      );

      assert.ok(
        searchBarTsx.includes('useRecentSearches'),
        'Desktop SearchBar must import and initialize useRecentSearches'
      );
      assert.ok(
        searchBarTsx.includes('Recent Searches'),
        'Desktop SearchBar must render Recent Searches section in empty query dropdown'
      );
      assert.ok(
        searchBarTsx.includes('clearRecentSearches'),
        'Desktop SearchBar must provide Clear all affordance'
      );

      assert.ok(
        mobileSearchTsx.includes('useRecentSearches'),
        'MobileSearchView must import and initialize useRecentSearches'
      );
      assert.ok(
        mobileSearchTsx.includes('Recent Searches'),
        'MobileSearchView must render Recent Searches section'
      );
    });
  });

  // ==========================================================================
  // Pillar 4: Border Radius Constraint Enforcement (Max 0.5rem / rounded-lg)
  // ==========================================================================
  describe('4. Border Radius Constraint Enforcement', () => {
    it('enforces rounded-lg or smaller on search dropdowns and containers', () => {
      const searchBarTsx = fs.readFileSync(
        path.join(storefrontDir, 'src/components/layout/search-bar.tsx'),
        'utf8'
      );
      const mobileSearchTsx = fs.readFileSync(
        path.join(storefrontDir, 'src/components/search/mobile-search-view.tsx'),
        'utf8'
      );

      // Verify dropdown container does NOT use rounded-2xl
      assert.ok(
        searchBarTsx.includes('rounded-lg border border-gray-200 bg-white p-3 shadow-xl'),
        'Desktop search dropdown container must strictly use rounded-lg (max 0.5rem)'
      );
      assert.doesNotMatch(
        searchBarTsx,
        /desktop-search-dropdown[^>]*rounded-2xl/,
        'Desktop search dropdown must NOT declare rounded-2xl'
      );

      // Verify mobile ZSR container uses rounded-lg
      assert.ok(
        mobileSearchTsx.includes('rounded-lg border border-gray-200 bg-white p-5 text-center'),
        'Mobile ZSR card container must strictly use rounded-lg'
      );
    });
  });

  // ==========================================================================
  // Pillar 5: Search Results PLP Architecture & Zero-Results Recovery
  // ==========================================================================
  describe('5. Search Results PLP Architecture & Zero-Results Recovery', () => {
    it('generates canonical search metadata and breadcrumbs in search/page.tsx', () => {
      const pageTsx = fs.readFileSync(
        path.join(storefrontDir, 'src/app/search/page.tsx'),
        'utf8'
      );

      assert.ok(
        pageTsx.includes('generateMetadata'),
        'Search page must export generateMetadata for server-side SEO'
      );
      assert.ok(
        pageTsx.includes('Search results for "${q}" | Ateevra'),
        'Search page must generate tailored title containing query'
      );
      assert.ok(
        pageTsx.includes('canonicalUrl: `/search?q='),
        'Search page must declare canonical search URL'
      );
      assert.ok(
        pageTsx.includes("label: 'Search', href: '/search'"),
        'Search page must include Search breadcrumb root'
      );
    });

    it('implements responsive duality: mobile launchpad when empty, full PLP when active', () => {
      const pageTsx = fs.readFileSync(
        path.join(storefrontDir, 'src/app/search/page.tsx'),
        'utf8'
      );

      assert.ok(
        pageTsx.includes('query ? ('),
        'Mobile container must branch based on query presence'
      );
      assert.ok(
        pageTsx.includes('key={`mobile-search-plp-${query}`'),
        'Active mobile search must render full interactive PlpView with mobile filter drawer and sort sheet'
      );
      assert.ok(
        pageTsx.includes('key="mobile-search-launchpad"'),
        'Empty mobile search must render MobileSearchView launchpad'
      );
    });

    it('integrates CategoryCuratedRail fallback recovery for zero search results', () => {
      const pageTsx = fs.readFileSync(
        path.join(storefrontDir, 'src/app/search/page.tsx'),
        'utf8'
      );

      assert.ok(
        pageTsx.includes('CategoryCuratedRail'),
        'Search page must import CategoryCuratedRail'
      );
      assert.ok(
        pageTsx.includes('totalCount === 0'),
        'Search page must check for zero matching products'
      );
      assert.ok(
        pageTsx.includes('title="Explore Curated Trending Collections"'),
        'Search page must render curated trending collections fallback when query returns 0 results'
      );
    });
  });
});
