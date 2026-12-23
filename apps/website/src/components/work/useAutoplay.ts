'use client';

import { useEffect, useRef, useState } from 'react';

/** Plays only while visible, never for visitors who asked for less motion, and stops when they pause it. */
export function useAutoplay<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [visible, setVisible] = useState(false);
  const [wanted, setWanted] = useState(false);
  useEffect(() => {
    setWanted(!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry!.isIntersecting), { threshold: 0.35 });
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);
  return { ref, wanted, setWanted, playing: visible && wanted };
}
