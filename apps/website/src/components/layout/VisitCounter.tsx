'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

/** Set only on the owner's own devices, by the button on the visitors page of the control app. Visitors get nothing stored. */
const OWN_DEVICE = 'rd-perangkat-pemilik';
export const isOwnDevice = () => { try { return localStorage.getItem(OWN_DEVICE) === '1'; } catch { return false; } };

/** No cookie, and nothing stored in a visitor's browser. Pages behind a secret link are never counted. */
export function countVisit(path: string) {
  if (isOwnDevice()) return;
  try { navigator.sendBeacon('/api/kunjungan', path); } catch { /* counting never gets in the way */ }
}

export function VisitCounter() {
  const pathname = usePathname();
  const [notice, setNotice] = useState<'marked' | 'counted' | 'failed' | null>(null);
  useEffect(() => {
    const mark = () => {
      if (location.hash !== '#ini-saya') return;
      try { localStorage.setItem(OWN_DEVICE, '1'); } catch { /* reported below */ }
      setNotice(isOwnDevice() ? 'marked' : 'failed');
      // Taken out of the address, so a copied link does not mark somebody else's device.
      history.replaceState(history.state, '', location.pathname + location.search);
    };
    mark();
    window.addEventListener('hashchange', mark);
    return () => window.removeEventListener('hashchange', mark);
  }, []);
  useEffect(() => {
    if (/^\/(bayar|penawaran|testimoni|pesanan|undangan)\/(?!buat$)/.test(pathname) || navigator.webdriver) return;
    const timer = setTimeout(() => countVisit(pathname), 1500); // someone who stays, not one who passes through
    return () => clearTimeout(timer);
  }, [pathname]);
  if (!notice) return null;
  return (
    <div className="own-device" role="status">
      <p>{notice === 'marked' ? 'Perangkat ini sudah ditandai. Kunjungan dari browser ini tidak dihitung lagi.' : notice === 'counted' ? 'Kunjungan dari browser ini dihitung lagi.' : 'Browser ini tidak mengizinkan penyimpanan, jadi tidak bisa ditandai. Coba bukan di mode penyamaran.'}</p>
      {notice === 'marked' && <button type="button" onClick={() => { try { localStorage.removeItem(OWN_DEVICE); } catch { /* nothing stored */ } setNotice('counted'); }}>Hitung lagi</button>}
      <button type="button" onClick={() => setNotice(null)}>Tutup</button>
    </div>
  );
}
