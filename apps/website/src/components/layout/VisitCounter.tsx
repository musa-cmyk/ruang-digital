'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

/** No cookie and nothing stored in the browser. Pages behind a secret link are never counted. */
export function countVisit(path: string) {
  try { navigator.sendBeacon('/api/kunjungan', path); } catch { /* counting never gets in the way */ }
}

export function VisitCounter() {
  const pathname = usePathname();
  useEffect(() => {
    if (/^\/(bayar|penawaran|testimoni)\//.test(pathname) || navigator.webdriver) return;
    const timer = setTimeout(() => countVisit(pathname), 1500); // someone who stays, not one who passes through
    return () => clearTimeout(timer);
  }, [pathname]);
  return null;
}
