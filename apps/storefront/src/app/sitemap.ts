import type { MetadataRoute } from 'next';
import { config } from '../config';
import { fetchCmsNavigation } from '../lib/strapi-client';
import { fetchCommerceProducts } from '../lib/commerce';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = config.site.url.replace(/\/+$/, '');
  const now = new Date();

  const entries: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified: now, changeFrequency: 'daily', priority: 1.0 },
    { url: `${baseUrl}/products`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${baseUrl}/sale`, lastModified: now, changeFrequency: 'daily', priority: 0.85 },
    { url: `${baseUrl}/trends`, lastModified: now, changeFrequency: 'daily', priority: 0.8 },
    { url: `${baseUrl}/pages/about-us`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${baseUrl}/policies/privacy-policy`, lastModified: now, changeFrequency: 'yearly', priority: 0.4 },
  ];

  const seenUrls = new Set(entries.map((e) => e.url));
  const addEntry = (pathOrUrl: string, priority: number, changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency']) => {
    if (!pathOrUrl || !pathOrUrl.startsWith('/')) return;
    const cleanPath = pathOrUrl.split('?')[0];
    const fullUrl = `${baseUrl}${cleanPath}`;
    if (seenUrls.has(fullUrl)) return;
    seenUrls.add(fullUrl);
    entries.push({ url: fullUrl, lastModified: now, changeFrequency, priority });
  };

  try {
    const headerNav = await fetchCmsNavigation('header-nav');
    const items = Array.isArray(headerNav?.items) ? headerNav.items : [];
    for (const cat of items) {
      if (cat?.href) addEntry(cat.href, 0.85, 'weekly');
      if (Array.isArray(cat?.groups)) {
        for (const grp of cat.groups) {
          for (const sub of grp?.items || []) {
            if (sub?.href) addEntry(sub.href, 0.75, 'weekly');
          }
        }
      }
      if (Array.isArray(cat?.featured)) {
        for (const feat of cat.featured) {
          if (feat?.href) addEntry(feat.href, 0.75, 'weekly');
        }
      }
    }
  } catch {
    // Non-blocking sitemap CMS fetch
  }

  try {
    const products = await fetchCommerceProducts({ limit: 100 });
    for (const prod of products) {
      if (prod?.handle) {
        addEntry(`/product/${prod.handle}`, 0.8, 'weekly');
      }
    }
  } catch {
    // Non-blocking sitemap product fetch
  }

  return entries;
}
