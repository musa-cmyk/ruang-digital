import type { ReactNode } from 'react';
import { generateRootVariablesCss } from '@/styles/theme-bridge';
import { Language } from '@/components/language/Language';
import { RedrawPulse } from '@/components/shell/RedrawPulse';
import { languageScript } from '@ruang-digital/ui/components/language';
import { ThemeProvider, themeBootstrapScript } from '@/components/theme';
import '@fontsource-variable/plus-jakarta-sans';
import '@/styles/globals.css';

export const viewport = { themeColor: '#0B1220' };

export const metadata = {
  appleWebApp: { capable: true, title: 'Kontrol RD', statusBarStyle: 'black' },
  title: 'Aplikasi Kontrol Ruang Digital',
  robots: { index: false, follow: false },
  description: 'Internal developer business management system for Ruang Digital',
};

const rootThemeCss = generateRootVariablesCss();

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html lang="id" data-theme="dark" suppressHydrationWarning>
      <head>
        <script
          id="rd-theme-bootstrap"
          dangerouslySetInnerHTML={{ __html: themeBootstrapScript }}
        />
        <script dangerouslySetInnerHTML={{ __html: languageScript }} />
        <style
          id="rd-theme-tokens"
          dangerouslySetInnerHTML={{ __html: rootThemeCss }}
        />
      </head>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
        <Language />
        <RedrawPulse />
      </body>
    </html>
  );
}

