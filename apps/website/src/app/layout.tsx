import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@fontsource-variable/plus-jakarta-sans';
import { PublicShell } from '@/components/layout/PublicShell';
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
    <html lang="id">
      <body><PublicShell>{children}</PublicShell></body>
    </html>
  );
}
