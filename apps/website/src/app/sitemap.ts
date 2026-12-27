import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  return ['', '/portfolio', '/services', '/request', '/contact', '/ulasan', '/privasi'].map(path => ({ url: `${SITE.url}${path}` }));
}
