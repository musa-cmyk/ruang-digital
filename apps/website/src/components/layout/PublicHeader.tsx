'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { SocialIcons } from './SocialIcons';
import { LanguageButton } from '@ruang-digital/ui/components/language';
import { useGlide } from '@/components/motion/Glide';
import { Logo } from '@ruang-digital/ui/components/logo';

const LINKS = [
  { href: '/portfolio', label: 'Karya' },
  { href: '/services', label: 'Layanan' },
  { href: '/harga', label: 'Harga' },
  { href: '/etalase', label: 'Etalase' },
  { href: '/#cara-kerja', label: 'Cara kerja' },
  { href: '/contact', label: 'Kontak' },
];

export function PublicHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [atSteps, setAtSteps] = useState(false);
  const row = useRef<HTMLDivElement>(null);
  const drop = useGlide(row, 'a', '[aria-current]', `${pathname}${atSteps}`);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const section = document.getElementById('cara-kerja');
    if (!section) { setAtSteps(false); return; }
    const watcher = new IntersectionObserver(([entry]) => setAtSteps(entry!.isIntersecting), { rootMargin: '-45% 0px -45% 0px' });
    watcher.observe(section);
    return () => watcher.disconnect();
  }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open]);
  const current = (href: string) => (href === '/#cara-kerja' ? (atSteps ? 'location' : undefined) : pathname === href ? 'page' : undefined);
  return (
    <header className="header">
      <div className="wrap header-row">
        <Link href="/" className="logo-link"><Logo /></Link>
        <LanguageButton className="lang-button lang-top" />
        <button type="button" className="menu-button" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}><i aria-hidden="true" />{open ? 'Tutup' : 'Menu'}</button>
        <nav id="menu" className={open ? 'nav is-open' : 'nav'} aria-label="Navigasi utama">
          <div className="nav-links" ref={row}>
            {drop}
            {LINKS.map((link, index) => <Link key={link.href} style={{ '--n': index } as CSSProperties} href={link.href} aria-current={current(link.href)} onClick={() => setOpen(false)}>{link.label}</Link>)}
          </div>
          <div className="nav-side">
            <LanguageButton className="lang-button lang-side" />
            <SocialIcons />
            <Link href="/request" className="button button-line water" aria-current={pathname === '/request' ? 'page' : undefined} onClick={() => setOpen(false)}>Kirim kebutuhan</Link>
          </div>
        </nav>
      </div>
    </header>
  );
}
