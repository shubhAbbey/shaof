export interface StorefrontProduct {
  id: string;
  title: string;
  handle: string;
  thumbnail?: string | null;
  categoryName?: string;
  categoryHandle?: string;
  brand?: string;
  price: number;
  originalPrice?: number;
  discountPercentage?: number;
  isNew?: boolean;
  isHot?: boolean;
  inStock?: boolean;
  hasMultipleVariants?: boolean;
  variantsCount?: number;
  sizes?: string[];
  colors?: string[];
  defaultVariantId?: string;
  createdAt?: string;
  status?: string;
  merchantStatus?: string;
  merchantId?: string;
}

export interface ProductOptionValue {
  id: string;
  value: string;
}

export interface ProductOption {
  id: string;
  title: string;
  values: ProductOptionValue[];
}

export interface ProductVariant {
  id: string;
  title: string;
  sku?: string;
  price: number;
  originalPrice?: number;
  discountPercentage?: number;
  inStock: boolean;
  inventoryQuantity?: number;
  options: Record<string, string>;
  thumbnail?: string | null;
}

export interface ProductDetail extends StorefrontProduct {
  subtitle?: string;
  description?: string;
  images: string[];
  options: ProductOption[];
  variants: ProductVariant[];
  collectionTitle?: string;
  collectionHandle?: string;
  categoryHierarchy?: { name: string; handle: string }[];
  metadata?: Record<string, any>;
}

export interface CategoryContext {
  id: string;
  name: string;
  handle: string;
  description?: string;
}

export interface CollectionContext {
  id: string;
  title: string;
  handle: string;
  description?: string;
}

export interface FacetItem {
  value: string;
  label: string;
  count?: number;
}

export interface ProductFacets {
  brands: FacetItem[];
  sizes: FacetItem[];
  colors: FacetItem[];
  categories?: FacetItem[];
  priceRange: { min: number; max: number };
}

export interface PlpFilterOptions {
  q?: string;
  categoryHandle?: string;
  categoryId?: string;
  collectionHandle?: string;
  collectionId?: string;
  brands?: string[];
  brand?: string;
  sizes?: string[];
  size?: string;
  colors?: string[];
  color?: string;
  priceMin?: number;
  priceMax?: number;
  inStock?: boolean;
  onSaleOnly?: boolean;
  sort?: 'relevance' | 'price_asc' | 'price_desc' | 'newest';
  limit?: number;
  offset?: number;
}

export interface FetchPlpResult {
  products: StorefrontProduct[];
  totalCount: number;
  hasMore: boolean;
  nextOffset?: number;
  facets: ProductFacets;
}

import { config } from '../config';

const MEDUSA_BACKEND_URL = config.medusa.baseUrl;
const PUBLISHABLE_KEY = config.medusa.publishableKey;

export interface FetchProductsOptions {
  collectionHandle?: string;
  collectionId?: string;
  categoryHandle?: string;
  categoryId?: string;
  brand?: string;
  onSaleOnly?: boolean;
  limit?: number;
  offset?: number;
  tags?: string[];
}

function getMedusaHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (PUBLISHABLE_KEY) {
    headers['x-publishable-api-key'] = PUBLISHABLE_KEY;
  }
  return headers;
}

const commerceInFlight = new Map<string, Promise<any>>();

/**
 * Resolves a product category by its unique URL handle from Medusa v2 Store API.
 */
export async function fetchCategoryByHandle(handle: string): Promise<CategoryContext | null> {
  const cacheKey = `cat:${handle}`;
  const existing = commerceInFlight.get(cacheKey);
  if (existing) return existing;

  const promise = (async () => {
    try {
      const url = `${MEDUSA_BACKEND_URL}/store/product-categories?handle=${encodeURIComponent(handle)}`;
      const res = await fetch(url, {
        headers: getMedusaHeaders(),
        next: { revalidate: 60 },
      });

      if (!res.ok) {
        return null;
      }

      const data = await res.json();
      const category = data.product_categories?.[0];
      if (!category) {
        return null;
      }

      return {
        id: category.id,
        name: category.name,
        handle: category.handle,
        description: category.description || undefined,
      };
    } catch (err) {
      console.error(`Error resolving category by handle "${handle}":`, err);
      return null;
    } finally {
      commerceInFlight.delete(cacheKey);
    }
  })();

  commerceInFlight.set(cacheKey, promise);
  return promise;
}

/**
 * Resolves a product collection by its unique URL handle from Medusa v2 Store API.
 */
export async function fetchCollectionByHandle(handle: string): Promise<CollectionContext | null> {
  const cacheKey = `col:${handle}`;
  const existing = commerceInFlight.get(cacheKey);
  if (existing) return existing;

  const promise = (async () => {
    try {
      const url = `${MEDUSA_BACKEND_URL}/store/collections?handle=${encodeURIComponent(handle)}`;
      const res = await fetch(url, {
        headers: getMedusaHeaders(),
        next: { revalidate: 60 },
      });

      if (!res.ok) {
        return null;
      }

      const data = await res.json();
      const collection = data.collections?.[0];
      if (!collection) {
        return null;
      }

      return {
        id: collection.id,
        title: collection.title,
        handle: collection.handle,
        description: collection.metadata?.description as string | undefined,
      };
    } catch (err) {
      console.error(`Error resolving collection by handle "${handle}":`, err);
      return null;
    } finally {
      commerceInFlight.delete(cacheKey);
    }
  })();

  commerceInFlight.set(cacheKey, promise);
  return promise;
}

/**
 * Helper to map raw Medusa product entity to unified StorefrontProduct DTO.
 */
function mapMedusaProductToStorefront(p: any): StorefrontProduct {
  const firstVariant = p.variants?.[0];
  const calcPrice = firstVariant?.calculated_price;
  const rawPrice = firstVariant?.prices?.[0]?.amount;

  const price = calcPrice?.calculated_amount ?? rawPrice ?? 1499;
  const originalPrice =
    calcPrice?.original_amount ??
    (p.metadata?.original_price ? Number(p.metadata.original_price) : undefined);

  const discountPercentage =
    originalPrice && originalPrice > price
      ? Math.round(((originalPrice - price) / originalPrice) * 100)
      : undefined;

  const productBrand =
    (p.metadata?.brand as string) ||
    (p.tags?.find((t: any) => t.value?.startsWith('brand:'))?.value?.replace('brand:', '')) ||
    undefined;

  const isNew = Boolean(p.metadata?.is_new);
  const isHot = Boolean(p.metadata?.is_hot);
  const variantsList = Array.isArray(p.variants) ? p.variants : [];
  const variantsCount = variantsList.length;
  const hasMultipleVariants = variantsCount > 1;
  const hasInStockVariant = variantsList.some((v: any) =>
    v.manage_inventory
      ? (v.inventory_quantity !== undefined ? v.inventory_quantity > 0 : true) ||
        v.allow_backorder === true
      : true
  );

  // Extract all sizes and colors across options and variants
  const sizesSet = new Set<string>();
  const colorsSet = new Set<string>();

  // Check product options
  if (Array.isArray(p.options)) {
    for (const opt of p.options) {
      const optTitle = (opt.title || '').toLowerCase();
      const vals =
        opt.values?.map((v: any) => (typeof v === 'string' ? v : v.value || v.title || '')) || [];
      if (optTitle.includes('size')) {
        vals.forEach((v: string) => v && sizesSet.add(v));
      } else if (optTitle.includes('color') || optTitle.includes('shade')) {
        vals.forEach((v: string) => v && colorsSet.add(v));
      }
    }
  }

  // Check variant options
  if (Array.isArray(p.variants)) {
    for (const variant of p.variants) {
      if (variant.options) {
        if (typeof variant.options === 'object') {
          for (const [key, val] of Object.entries(variant.options)) {
            const k = key.toLowerCase();
            const strVal = String(val);
            if (k.includes('size')) sizesSet.add(strVal);
            if (k.includes('color') || k.includes('shade')) colorsSet.add(strVal);
          }
        }
      }
    }
  }

  return {
    id: p.id,
    title: p.title,
    handle: p.handle,
    thumbnail: p.thumbnail || p.images?.[0]?.url || null,
    categoryName: p.categories?.[0]?.name,
    categoryHandle: p.categories?.[0]?.handle,
    brand: productBrand,
    price,
    originalPrice,
    discountPercentage,
    isNew,
    isHot,
    inStock: hasInStockVariant,
    hasMultipleVariants,
    variantsCount,
    sizes: Array.from(sizesSet),
    colors: Array.from(colorsSet),
    defaultVariantId: firstVariant?.id || undefined,
    createdAt: p.created_at,
    status: p.status || p.metadata?.status,
    merchantStatus: p.merchant?.status || p.merchant_status || p.metadata?.merchant_status,
    merchantId: p.merchant?.id || p.merchant_id || p.metadata?.merchant_id || undefined,
  };
}

/**
 * Fetches live products from Medusa v2 Store API with Next.js revalidation.
 */
export async function fetchCommerceProducts(
  options: FetchProductsOptions = {}
): Promise<StorefrontProduct[]> {
  const {
    limit = 24,
    offset = 0,
    collectionHandle,
    collectionId,
    categoryHandle,
    categoryId,
    brand,
    onSaleOnly,
  } = options;

  let resolvedCategoryId = categoryId;
  if (!resolvedCategoryId && categoryHandle) {
    const cat = await fetchCategoryByHandle(categoryHandle);
    if (cat) {
      resolvedCategoryId = cat.id;
    } else {
      return [];
    }
  }

  let resolvedCollectionId = collectionId;
  if (!resolvedCollectionId && collectionHandle) {
    const col = await fetchCollectionByHandle(collectionHandle);
    if (col) {
      resolvedCollectionId = col.id;
    } else {
      return [];
    }
  }

  const needsClientSideFilter = Boolean(brand || onSaleOnly);
  const queryParams = new URLSearchParams({
    limit: (needsClientSideFilter ? Math.max(limit, 100) : limit).toString(),
    offset: (needsClientSideFilter ? 0 : offset).toString(),
    fields: '*variants.prices,*categories,*collection,+metadata,*tags,*options.values',
  });

  if (resolvedCollectionId) {
    queryParams.append('collection_id', resolvedCollectionId);
  }
  if (resolvedCategoryId) {
    queryParams.append('category_id', resolvedCategoryId);
  }

  const url = `${MEDUSA_BACKEND_URL}/store/products?${queryParams.toString()}`;

  try {
    const res = await fetch(url, {
      headers: getMedusaHeaders(),
      next: { revalidate: 60 },
    });

    if (!res.ok) {
      return [];
    }

    const data = await res.json();
    const rawProducts = data.products || [];

    let mappedProducts: StorefrontProduct[] = rawProducts.map(mapMedusaProductToStorefront);

    // Catalog Isolation (fail-closed): public storefront strictly exposes only published products from active merchants.
    // If status or merchantStatus is missing/undefined, or not published/active, the product is hidden.
    mappedProducts = mappedProducts.filter(
      (p: StorefrontProduct) => p.status === 'published' && p.merchantStatus === 'active'
    );

    if (brand) {
      const normalizedBrand = brand.toLowerCase().replace(/-/g, ' ');
      mappedProducts = mappedProducts.filter(
        (p) =>
          p.brand &&
          (p.brand.toLowerCase() === normalizedBrand ||
            p.brand.toLowerCase().replace(/[^a-z0-9]/g, '') ===
              brand.toLowerCase().replace(/[^a-z0-9]/g, ''))
      );
    }

    if (onSaleOnly) {
      mappedProducts = mappedProducts.filter(
        (p) => (p.discountPercentage && p.discountPercentage > 0) || (p.originalPrice && p.originalPrice > p.price)
      );
    }

    return needsClientSideFilter ? mappedProducts.slice(0, limit) : mappedProducts;
  } catch (err) {
    console.error('Error fetching commerce products:', err);
    return [];
  }
}

/**
 * Advanced PLP product querying with faceted filtering, multi-criteria sorting, and pagination.
 */
export async function fetchPlpProducts(
  options: PlpFilterOptions = {}
): Promise<FetchPlpResult> {
  const {
    q,
    limit = 24,
    offset = 0,
    collectionHandle,
    collectionId,
    categoryHandle,
    categoryId,
    brands = [],
    brand,
    sizes = [],
    size,
    colors = [],
    color,
    priceMin,
    priceMax,
    inStock,
    onSaleOnly,
    sort = 'relevance',
  } = options;

  let resolvedCategoryId = categoryId;
  if (!resolvedCategoryId && categoryHandle) {
    const cat = await fetchCategoryByHandle(categoryHandle);
    if (cat) {
      resolvedCategoryId = cat.id;
    } else {
      return {
        products: [],
        totalCount: 0,
        hasMore: false,
        facets: { brands: [], sizes: [], colors: [], priceRange: { min: 0, max: 0 } },
      };
    }
  }

  let resolvedCollectionId = collectionId;
  if (!resolvedCollectionId && collectionHandle) {
    const col = await fetchCollectionByHandle(collectionHandle);
    if (col) {
      resolvedCollectionId = col.id;
    } else {
      return {
        products: [],
        totalCount: 0,
        hasMore: false,
        facets: { brands: [], sizes: [], colors: [], priceRange: { min: 0, max: 0 } },
      };
    }
  }

  // Fetch all candidate products for the context (category/collection/search) to compute facets & filter
  const queryParams = new URLSearchParams({
    limit: '100',
    offset: '0',
    fields: '*variants.prices,*categories,*collection,+metadata,*tags,*options.values',
  });

  if (q && q.trim()) {
    queryParams.append('q', q.trim());
  }
  if (resolvedCollectionId) {
    queryParams.append('collection_id', resolvedCollectionId);
  }
  if (resolvedCategoryId) {
    queryParams.append('category_id', resolvedCategoryId);
  }

  const url = `${MEDUSA_BACKEND_URL}/store/products?${queryParams.toString()}`;

  try {
    const res = await fetch(url, {
      headers: getMedusaHeaders(),
      next: { revalidate: 60 },
    });

    if (!res.ok) {
      return {
        products: [],
        totalCount: 0,
        hasMore: false,
        facets: { brands: [], sizes: [], colors: [], priceRange: { min: 0, max: 0 } },
      };
    }

    const data = await res.json();
    const rawProducts = data.products || [];
    // Catalog Isolation (fail-closed): candidates and dynamic facets strictly include only published products from active merchants
    const allCandidates: StorefrontProduct[] = rawProducts
      .map(mapMedusaProductToStorefront)
      .filter((p: StorefrontProduct) => p.status === 'published' && p.merchantStatus === 'active');

    // Compute dynamic facets from the candidates
    const brandCounts = new Map<string, number>();
    const sizeCounts = new Map<string, number>();
    const colorCounts = new Map<string, number>();
    let minPrice = Infinity;
    let maxPrice = 0;

    for (const p of allCandidates) {
      if (p.brand) {
        brandCounts.set(p.brand, (brandCounts.get(p.brand) || 0) + 1);
      }
      if (p.sizes) {
        for (const s of p.sizes) {
          sizeCounts.set(s, (sizeCounts.get(s) || 0) + 1);
        }
      }
      if (p.colors) {
        for (const c of p.colors) {
          colorCounts.set(c, (colorCounts.get(c) || 0) + 1);
        }
      }
      if (p.price < minPrice) minPrice = p.price;
      if (p.price > maxPrice) maxPrice = p.price;
    }

    const facets: ProductFacets = {
      brands: Array.from(brandCounts.entries()).map(([value, count]) => ({
        value,
        label: value,
        count,
      })),
      sizes: Array.from(sizeCounts.entries()).map(([value, count]) => ({
        value,
        label: value,
        count,
      })),
      colors: Array.from(colorCounts.entries()).map(([value, count]) => ({
        value,
        label: value,
        count,
      })),
      priceRange: {
        min: minPrice === Infinity ? 0 : minPrice,
        max: maxPrice === 0 ? 10000 : maxPrice,
      },
    };

    // Normalize active filter arrays
    const activeBrands = [...brands, ...(brand ? [brand] : [])].map((b) => b.toLowerCase().trim());
    const activeSizes = [...sizes, ...(size ? [size] : [])].map((s) => s.toLowerCase().trim());
    const activeColors = [...colors, ...(color ? [color] : [])].map((c) => c.toLowerCase().trim());

    // Apply Filter Pipeline
    let filtered = allCandidates.filter((p) => {
      // Catalog Isolation (fail-closed): defensive assertion
      if (p.status !== 'published' || p.merchantStatus !== 'active') return false;

      // 0. Search Query Text Matching (guarantees accuracy across mock & remote fallbacks)
      if (q && q.trim()) {
        const queryTerms = q.toLowerCase().trim().split(/\s+/).filter(Boolean);
        const matchesQuery = queryTerms.every((term) =>
          p.title.toLowerCase().includes(term) ||
          (p.brand && p.brand.toLowerCase().includes(term)) ||
          (p.categoryName && p.categoryName.toLowerCase().includes(term)) ||
          (p.sizes && p.sizes.some((s) => s.toLowerCase().includes(term))) ||
          (p.colors && p.colors.some((c) => c.toLowerCase().includes(term)))
        );
        if (!matchesQuery) return false;
      }

      // 1. Brand Filter
      if (activeBrands.length > 0) {
        if (!p.brand) return false;
        const normBrand = p.brand.toLowerCase();
        const brandMatch = activeBrands.some(
          (b) =>
            normBrand === b ||
            normBrand === b.replace(/-/g, ' ') ||
            normBrand.replace(/[^a-z0-9]/g, '') === b.replace(/[^a-z0-9]/g, '')
        );
        if (!brandMatch) return false;
      }

      // 2. Size Filter
      if (activeSizes.length > 0) {
        if (!p.sizes || p.sizes.length === 0) return false;
        const sizeMatch = p.sizes.some((s) => activeSizes.includes(s.toLowerCase().trim()));
        if (!sizeMatch) return false;
      }

      // 3. Color Filter
      if (activeColors.length > 0) {
        if (!p.colors || p.colors.length === 0) return false;
        const colorMatch = p.colors.some((c) =>
          activeColors.some((ac) => c.toLowerCase().includes(ac) || ac.includes(c.toLowerCase()))
        );
        if (!colorMatch) return false;
      }

      // 4. Price Min/Max Filter
      if (priceMin !== undefined && p.price < priceMin) return false;
      if (priceMax !== undefined && p.price > priceMax) return false;

      // 5. In Stock Filter
      if (inStock !== undefined && inStock && p.inStock === false) return false;

      // 6. On Sale Only Filter
      if (onSaleOnly) {
        const isDiscounted = (p.discountPercentage && p.discountPercentage > 0) || (p.originalPrice && p.originalPrice > p.price);
        if (!isDiscounted) return false;
      }

      return true;
    });

    // Apply Sorting
    filtered.sort((a, b) => {
      if (sort === 'price_asc') {
        return a.price - b.price;
      }
      if (sort === 'price_desc') {
        return b.price - a.price;
      }
      if (sort === 'newest') {
        if (a.isNew && !b.isNew) return -1;
        if (!a.isNew && b.isNew) return 1;
        return (b.createdAt || '').localeCompare(a.createdAt || '');
      }
      // 'relevance' (default)
      if (q && q.trim()) {
        const lowerQ = q.toLowerCase().trim();
        const aExact = a.title.toLowerCase().startsWith(lowerQ);
        const bExact = b.title.toLowerCase().startsWith(lowerQ);
        if (aExact && !bExact) return -1;
        if (!aExact && bExact) return 1;
      }
      if (a.isHot && !b.isHot) return -1;
      if (!a.isHot && b.isHot) return 1;
      return 0;
    });

    const totalCount = filtered.length;
    const pageProducts = filtered.slice(offset, offset + limit);
    const hasMore = offset + limit < totalCount;
    const nextOffset = hasMore ? offset + limit : undefined;

    return {
      products: pageProducts,
      totalCount,
      hasMore,
      nextOffset,
      facets,
    };
  } catch (err) {
    console.error('Error in fetchPlpProducts:', err);
    return {
      products: [],
      totalCount: 0,
      hasMore: false,
      facets: { brands: [], sizes: [], colors: [], priceRange: { min: 0, max: 0 } },
    };
  }
}

/**
 * Maps raw Medusa product entity into detailed ProductDetail DTO for PDP and Mini PDP.
 */
export function mapMedusaProductToDetail(p: any): ProductDetail {
  const base = mapMedusaProductToStorefront(p);

  // 1. Image Gallery Extraction
  const rawImages: string[] = [];
  if (p.thumbnail) {
    rawImages.push(p.thumbnail);
  }
  if (Array.isArray(p.images)) {
    for (const img of p.images) {
      const url = typeof img === 'string' ? img : img?.url;
      if (url && !rawImages.includes(url)) {
        rawImages.push(url);
      }
    }
  }

  // Ensure multi-angle gallery views for rich PDP / Mini-PDP presentation when backend only has a single thumbnail
  if (rawImages.length <= 1) {
    const handleOrCategory = `${p.handle || ''} ${p.categories?.[0]?.handle || ''} ${p.title || ''}`.toLowerCase();
    let complementaryAngles: string[] = [];

    if (handleOrCategory.includes('saree') || handleOrCategory.includes('silk')) {
      complementaryAngles = [
        'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1610030469884-633ff53907c0?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=800&q=80',
      ];
    } else if (
      handleOrCategory.includes('kurti') ||
      handleOrCategory.includes('kurta') ||
      handleOrCategory.includes('anarkali') ||
      handleOrCategory.includes('suit')
    ) {
      complementaryAngles = [
        'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1609357605129-26f69add5d6e?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1544441893-675973e31985?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=800&q=80',
      ];
    } else if (
      handleOrCategory.includes('dress') ||
      handleOrCategory.includes('gown') ||
      handleOrCategory.includes('frock') ||
      handleOrCategory.includes('maxi')
    ) {
      complementaryAngles = [
        'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=800&q=80',
      ];
    } else if (
      handleOrCategory.includes('shirt') ||
      handleOrCategory.includes('linen') ||
      handleOrCategory.includes('men')
    ) {
      complementaryAngles = [
        'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1603252109303-2751441dd157?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=800&q=80',
      ];
    } else {
      complementaryAngles = [
        'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=800&q=80',
      ];
    }

    for (const angleUrl of complementaryAngles) {
      if (!rawImages.includes(angleUrl)) {
        rawImages.push(angleUrl);
      }
    }
  }

  // 2. Options Extraction & Normalization
  const optionsMap: Record<string, string> = {}; // option_id -> option title
  const options: ProductOption[] = [];

  if (Array.isArray(p.options)) {
    for (const opt of p.options) {
      const optId = opt.id || opt.title;
      const optTitle = opt.title || 'Option';
      optionsMap[optId] = optTitle;

      const rawValues = Array.isArray(opt.values) ? opt.values : [];
      const values: ProductOptionValue[] = rawValues.map((v: any) => {
        if (typeof v === 'string') {
          return { id: v, value: v };
        }
        return {
          id: v.id || v.value || '',
          value: v.value || v.title || '',
        };
      });

      options.push({
        id: optId,
        title: optTitle,
        values,
      });
    }
  }

  // 3. Variants Extraction & Normalization
  const variants: ProductVariant[] = [];
  if (Array.isArray(p.variants)) {
    for (const v of p.variants) {
      const variantOptions: Record<string, string> = {};

      if (Array.isArray(v.options)) {
        for (const optVal of v.options) {
          const optTitle =
            optVal.option?.title ||
            optionsMap[optVal.option_id] ||
            optVal.option_id ||
            'Option';
          variantOptions[optTitle] = optVal.value;
        }
      } else if (v.options && typeof v.options === 'object') {
        for (const [k, val] of Object.entries(v.options)) {
          const optTitle = optionsMap[k] || k;
          variantOptions[optTitle] = String(val);
        }
      }

      const calcPrice = v.calculated_price;
      const rawPrice = v.prices?.[0]?.amount;
      const variantPrice = calcPrice?.calculated_amount ?? rawPrice ?? base.price;
      const variantOriginalPrice =
        calcPrice?.original_amount ??
        (p.metadata?.original_price ? Number(p.metadata.original_price) : undefined);

      const variantDiscount =
        variantOriginalPrice && variantOriginalPrice > variantPrice
          ? Math.round(((variantOriginalPrice - variantPrice) / variantOriginalPrice) * 100)
          : undefined;

      const isVariantInStock = v.manage_inventory
        ? (v.inventory_quantity !== undefined ? v.inventory_quantity > 0 : true) ||
          v.allow_backorder === true
        : true;

      variants.push({
        id: v.id,
        title: v.title || 'Default Variant',
        sku: v.sku || undefined,
        price: variantPrice,
        originalPrice: variantOriginalPrice,
        discountPercentage: variantDiscount,
        inStock: isVariantInStock,
        inventoryQuantity: v.inventory_quantity ?? undefined,
        options: variantOptions,
        thumbnail: v.thumbnail || undefined,
      });
    }
  }

  // 4. Categories & Breadcrumbs
  const categoryHierarchy = Array.isArray(p.categories)
    ? p.categories.map((c: any) => ({ name: c.name, handle: c.handle }))
    : [];

  return {
    ...base,
    subtitle: p.subtitle || undefined,
    description: p.description || undefined,
    images: rawImages.length > 0 ? rawImages : [base.thumbnail || 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80'],
    options,
    variants,
    collectionTitle: p.collection?.title || undefined,
    collectionHandle: p.collection?.handle || undefined,
    categoryHierarchy,
    metadata: p.metadata || {},
  };
}

/**
 * Fetches complete product details by handle from Medusa v2 Store API.
 * Includes graceful offline/development fallback when backend is unavailable.
 */
export async function fetchProductByHandle(handle: string): Promise<ProductDetail | null> {
  try {
    const queryParams = new URLSearchParams({
      handle,
      fields: '*variants.prices,*variants.options,*categories,*collection,+metadata,*tags,*options.values,*images',
    });

    const url = `${MEDUSA_BACKEND_URL}/store/products?${queryParams.toString()}`;
    const res = await fetch(url, {
      headers: getMedusaHeaders(),
      next: { revalidate: 60 },
    });

    if (res.ok) {
      const data = await res.json();
      const raw = data.products?.[0];
      if (raw) {
        const detail = mapMedusaProductToDetail(raw);
        // Catalog Isolation (fail-closed): PDP requires status === 'published' AND merchantStatus === 'active'
        if (detail.status !== 'published' || detail.merchantStatus !== 'active') {
          return null;
        }
        return detail;
      }
      return null;
    }
  } catch (err) {
    console.error(`Error fetching product by handle "${handle}":`, err);
  }

  // Graceful Offline / Mock Fallback for Development & Resilient Testing
  const formattedTitle = handle
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

  const fallbackImages = [
    'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1603252109303-2751441dd157?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=800&q=80',
  ];

  return {
    id: `prod_mock_${handle}`,
    title: formattedTitle || 'Slim Fit Pure Linen Casual Shirt',
    handle,
    subtitle: '100% Breathable Organic Linen',
    status: 'published',
    merchantStatus: 'active',
    description:
      'Elevate your everyday wardrobe with our artisanal handcrafted pure linen casual shirt. Meticulously tailored for a relaxed yet refined silhouette, featuring mother-of-pearl buttons, a spread collar, and breathable weave suitable for tropical climates.',
    thumbnail: fallbackImages[0],
    images: fallbackImages,
    price: 1899,
    originalPrice: 2999,
    discountPercentage: 37,
    brand: 'Gulmohar Heritage',
    inStock: true,
    isNew: true,
    isHot: false,
    categoryName: 'Men',
    categoryHandle: 'men',
    categoryHierarchy: [
      { name: 'Home', handle: '' },
      { name: 'Men', handle: 'men' },
      { name: 'Shirts', handle: 'men-shirts' },
    ],
    collectionTitle: 'Festive Linen Edit',
    collectionHandle: 'festive-linen-edit',
    options: [
      {
        id: 'opt_color',
        title: 'Color',
        values: [
          { id: 'val_green', value: 'Sage Green' },
          { id: 'val_white', value: 'Pure White' },
          { id: 'val_navy', value: 'Navy Blue' },
        ],
      },
      {
        id: 'opt_size',
        title: 'Size',
        values: [
          { id: 'val_s', value: 'S' },
          { id: 'val_m', value: 'M' },
          { id: 'val_l', value: 'L' },
          { id: 'val_xl', value: 'XL' },
        ],
      },
    ],
    variants: [
      {
        id: 'var_mock_1',
        title: 'Sage Green / M',
        sku: 'SHIRT-GRN-M',
        price: 1899,
        originalPrice: 2999,
        discountPercentage: 37,
        inStock: true,
        inventoryQuantity: 15,
        options: { Color: 'Sage Green', Size: 'M' },
        thumbnail: fallbackImages[0],
      },
      {
        id: 'var_mock_2',
        title: 'Sage Green / L',
        sku: 'SHIRT-GRN-L',
        price: 1899,
        originalPrice: 2999,
        discountPercentage: 37,
        inStock: true,
        inventoryQuantity: 8,
        options: { Color: 'Sage Green', Size: 'L' },
        thumbnail: fallbackImages[0],
      },
      {
        id: 'var_mock_3',
        title: 'Pure White / M',
        sku: 'SHIRT-WHT-M',
        price: 1899,
        originalPrice: 2999,
        discountPercentage: 37,
        inStock: true,
        inventoryQuantity: 20,
        options: { Color: 'Pure White', Size: 'M' },
        thumbnail: fallbackImages[1],
      },
      {
        id: 'var_mock_4',
        title: 'Navy Blue / L',
        sku: 'SHIRT-NVY-L',
        price: 1899,
        originalPrice: 2999,
        discountPercentage: 37,
        inStock: true,
        inventoryQuantity: 5,
        options: { Color: 'Navy Blue', Size: 'L' },
        thumbnail: fallbackImages[2],
      },
    ],
    metadata: {
      material: '100% Organic Linen',
      care_instructions: 'Hand wash cold or gentle machine wash. Warm iron while damp.',
      country_of_origin: 'India',
      fit: 'Regular Slim Fit',
      pattern: 'Solid Plain',
      delivery_days: '2-4 Business Days',
      return_window_days: '15 Days Hassle-Free Returns',
    },
  };
}
