'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

/** Gives phones what the pointer gives laptops: a tap fills with water, and the panel in the middle of the screen moves. */
export function TouchMotion() {
  const pathname = usePathname();
  useEffect(() => {
    const press = (event: PointerEvent) => {
      const target = event.pointerType === 'mouse' ? null : (event.target as Element).closest?.('.water');
      if (!target) return;
      target.classList.add('is-wet');
      setTimeout(() => target.classList.remove('is-wet'), 1100);
    };
    document.addEventListener('pointerdown', press, { passive: true });
    return () => document.removeEventListener('pointerdown', press);
  }, []);
  useEffect(() => {
    if (!window.matchMedia('(hover: none)').matches) return;
    const watcher = new IntersectionObserver((entries) => entries.forEach((entry) => entry.target.classList.toggle('is-near', entry.isIntersecting)), { rootMargin: '-38% 0px -38% 0px' });
    document.querySelectorAll('.panel').forEach((panel) => watcher.observe(panel));
    return () => watcher.disconnect();
  }, [pathname]);
  return null;
}
