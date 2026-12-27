'use client';

import { useEffect, useRef, useState } from 'react';

/** Plays only while visible, never for visitors who asked for less motion, and stops while pointed at or reached by keyboard. */
export function useAutoplay<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [visible, setVisible] = useState(false);
  const [wanted, setWanted] = useState(false);
  const [held, setHeld] = useState(false);
  useEffect(() => {
    setWanted(!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const box = ref.current!;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry!.isIntersecting), { threshold: 0.35 });
    observer.observe(box);
    const hold = () => setHeld(true);
    const release = () => setHeld(false);
    const focus = (event: FocusEvent) => { if ((event.target as Element).matches(':focus-visible')) hold(); };
    // A finger holds it until the next tap elsewhere; a mouse until it leaves.
    const leave = (event: PointerEvent) => { if (event.pointerType === 'mouse') release(); };
    const elsewhere = (event: PointerEvent) => { if (event.pointerType !== 'mouse' && !box.contains(event.target as Node)) release(); };
    box.addEventListener('pointerenter', hold);
    box.addEventListener('pointerleave', leave);
    box.addEventListener('focusin', focus);
    box.addEventListener('focusout', release);
    document.addEventListener('pointerdown', elsewhere, { passive: true });
    return () => {
      observer.disconnect();
      box.removeEventListener('pointerenter', hold);
      box.removeEventListener('pointerleave', leave);
      box.removeEventListener('focusin', focus);
      box.removeEventListener('focusout', release);
      document.removeEventListener('pointerdown', elsewhere);
    };
  }, []);
  return { ref, playing: visible && wanted && !held };
}
