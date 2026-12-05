import type { MetadataRoute } from 'next';
import { config } from '../config';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = config.site.url.replace(/\/+$/, '');

  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/'],
        disallow: [
          '/api/',
          '/admin/',
          '/merchant/',
          '/account',
          '/account/',
          '/cart',
          '/checkout',
          '/checkout/',
          '/wishlist',
          '/login',
          '/register',
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
