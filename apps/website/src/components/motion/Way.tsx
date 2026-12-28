'use client';

import { useEffect } from 'react';

/** The order of the menu. A page further along comes in from the right, an earlier one from the left. */
const ORDER = ['/', '/portfolio', '/services', '/etalase', '/contact', '/ulasan', '/request', '/privasi'];
const place = (path: string) => { const at = ORDER.findIndex((page) => page !== '/' && path.startsWith(page)); return at < 0 ? 0 : at + path.split('/').length / 100; };

export function Way() {
  useEffect(() => {
    let here = location.pathname;
    const go = (to: string, back: boolean) => {
      if (to === here) return;
      const root = document.documentElement;
      root.dataset.way = place(to) < place(here) ? 'back' : 'on';
      // The browser's own back and forward buttons change the page at once; the new page then slides in by itself.
      root.toggleAttribute('data-pop', back);
      here = to;
    };
    const click = (event: MouseEvent) => {
      const link = (event.target as Element).closest?.<HTMLAnchorElement>('a[href]');
      if (link && link.origin === location.origin && !link.target && !link.hasAttribute('download') && !(event.metaKey || event.ctrlKey || event.shiftKey)) go(link.pathname, false);
    };
    const pop = () => go(location.pathname, true);
    document.addEventListener('click', click, true);
    window.addEventListener('popstate', pop, true);
    return () => { document.removeEventListener('click', click, true); window.removeEventListener('popstate', pop, true); };
  }, []);
  return null;
}
