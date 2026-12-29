'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';

/** Looks again every few seconds while a payment is being confirmed, but not in a tab nobody sees. */
export function AutoRefresh({ every = 5, times = 24 }: { every?: number; times?: number }) {
  const router = useRouter();
  const count = useRef(0);
  useEffect(() => {
    const look = () => { if (document.hidden) return; if (++count.current > times) clearInterval(timer); else router.refresh(); };
    const timer = setInterval(look, every * 1000);
    document.addEventListener('visibilitychange', look);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', look); };
  }, [router, every, times]);
  return null;
}
