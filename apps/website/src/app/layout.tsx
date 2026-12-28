import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@fontsource-variable/plus-jakarta-sans';
import { PublicShell } from '@/components/layout/PublicShell';
import { Language } from '@/components/language/Language';
import { languageScript } from '@ruang-digital/ui/components/language';
import { SITE } from '@/lib/site';
import './globals.css';

const description = 'Ruang Digital membuat website, aplikasi kasir, aplikasi sekolah, dan template digital. Ceritakan kebutuhanmu, lalu terima penawaran tertulis.';

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: 'Ruang Digital: pembuatan website dan aplikasi', template: '%s | Ruang Digital' },
  description,
  openGraph: { siteName: SITE.name, locale: 'id_ID', type: 'website', title: 'Ruang Digital: pembuatan website dan aplikasi', description },
};

export const viewport: Viewport = { themeColor: '#0B1220' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: languageScript }} /></head>
      <body><PublicShell>{children}</PublicShell><Language /></body>
    </html>
  );
}
