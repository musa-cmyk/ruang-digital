'use client';

import { useEffect } from 'react';

/** Gives phones what the pointer gives laptops: a tapped button fills with water for a moment. */
export function TouchWater() {
  useEffect(() => {
    const press = (event: PointerEvent) => {
      const target = event.pointerType === 'mouse' ? null : (event.target as Element).closest?.('.water');
      if (!target) return;
      target.classList.add('is-wet');
      setTimeout(() => target.classList.remove('is-wet'), 900);
    };
    document.addEventListener('pointerdown', press, { passive: true });
    return () => document.removeEventListener('pointerdown', press);
  }, []);
  return null;
}
