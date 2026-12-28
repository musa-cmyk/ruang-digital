import type { ReactNode } from 'react';
import { PublicHeader } from './PublicHeader';
import { PublicFooter } from './PublicFooter';
import { TouchMotion } from '@/components/motion/TouchMotion';
import { Way } from '@/components/motion/Way';
import { VisitCounter } from './VisitCounter';

export interface PublicShellProps {
  children: ReactNode;
}

export function PublicShell({ children }: PublicShellProps) {
  return (
    <>
      <a className="skip-link" href="#isi">Langsung ke isi</a>
      <PublicHeader />
      <main id="isi">{children}</main>
      <PublicFooter />
      <TouchMotion />
      <Way />
      <VisitCounter />
    </>
  );
}
