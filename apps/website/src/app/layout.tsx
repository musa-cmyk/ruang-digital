import type { ReactNode } from 'react';
import { PublicShell } from '@/components/layout/PublicShell';

export const metadata = {
  title: 'Ruang Digital — Solusi Pengembangan Perangkat Lunak',
  description: 'Ruang Digital — Developer Business & Digital Solutions',
};

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html lang="id">
      <body>
        <PublicShell>{children}</PublicShell>
      </body>
    </html>
  );
}
