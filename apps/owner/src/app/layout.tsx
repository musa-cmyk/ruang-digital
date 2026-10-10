import type { ReactNode } from 'react';
import { generateRootVariablesCss } from '@/styles/theme-bridge';
import { ThemeProvider, themeBootstrapScript } from '@/components/theme';
import '@/styles/globals.css';

export const metadata = {
  title: 'Ruang Digital — Owner Operating System',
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
        <style
          id="rd-theme-tokens"
          dangerouslySetInnerHTML={{ __html: rootThemeCss }}
        />
      </head>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}

