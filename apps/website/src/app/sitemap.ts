import type { MetadataRoute } from 'next';
import { getWorks } from '@/lib/portfolio';
import { SITE } from '@/lib/site';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const works = await getWorks().catch(() => []);
  return ['', '/portfolio', ...works.map((work) => `/portfolio/${work.slug}`), '/services', '/request', '/contact', '/ulasan', '/privasi'].map((path) => ({ url: `${SITE.url}${path}` }));
}
