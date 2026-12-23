'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';

/** Checks again every 5 seconds for up to two minutes while a payment is being confirmed. */
export function AutoRefresh() {
  const router = useRouter();
  const count = useRef(0);
  useEffect(() => {
    const timer = setInterval(() => { if (++count.current > 24) clearInterval(timer); else router.refresh(); }, 5000);
    return () => clearInterval(timer);
  }, [router]);
  return null;
}
