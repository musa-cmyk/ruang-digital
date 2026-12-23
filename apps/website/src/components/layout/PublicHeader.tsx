'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Logo } from '@ruang-digital/ui/components/logo';

const LINKS = [
  { href: '/portfolio', label: 'Karya' },
  { href: '/services', label: 'Layanan' },
  { href: '/#cara-kerja', label: 'Cara kerja' },
  { href: '/contact', label: 'Kontak' },
];

export function PublicHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  return (
    <header className="header">
      <div className="wrap header-row">
        <Link href="/" className="logo-link"><Logo /></Link>
        <button type="button" className="menu-button" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>{open ? 'Tutup' : 'Menu'}</button>
        <nav id="menu" className={open ? 'nav is-open' : 'nav'} aria-label="Navigasi utama">
          {LINKS.map(link => <Link key={link.href} href={link.href} aria-current={pathname === link.href ? 'page' : undefined} onClick={() => setOpen(false)}>{link.label}</Link>)}
          <Link href="/request" className="button button-dark" onClick={() => setOpen(false)}>Kirim kebutuhan</Link>
        </nav>
      </div>
    </header>
  );
}
