import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  return ['', '/services', '/request', '/contact'].map(path => ({ url: `${SITE.url}${path}` }));
}
