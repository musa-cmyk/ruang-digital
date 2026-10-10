import type { ReactNode } from 'react';
import { PublicHeader } from './PublicHeader';
import { PublicFooter } from './PublicFooter';

export interface PublicShellProps {
  children: ReactNode;
}

export function PublicShell({ children }: PublicShellProps) {
  return (
    <div data-website-shell="root">
      <PublicHeader />
      <main data-website-slot="main">{children}</main>
      <PublicFooter />
    </div>
  );
}
