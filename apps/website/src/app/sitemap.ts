import type { MetadataRoute } from 'next';
import { getWorks } from '@/lib/portfolio';
import { getProducts } from '@/lib/store';
import { SITE } from '@/lib/site';
import { MODELS } from '@ruang-digital/business';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [works, products] = await Promise.all([getWorks().catch(() => []), getProducts().catch(() => [])]);
  return ['', '/portfolio', ...works.map((work) => `/portfolio/${work.slug}`), '/services', '/harga', '/model', ...MODELS.map((model) => `/model/${model.code.toLowerCase()}`), '/demo', '/etalase', '/beli', '/boxqu', '/undangan/buat', ...products.map((product) => `/etalase/${product.slug}`), '/request', '/contact', '/ulasan', '/privasi'].map((path) => ({ url: `${SITE.url}${path}` }));
}
