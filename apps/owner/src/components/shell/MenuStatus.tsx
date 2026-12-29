'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { TriangleAlert } from 'lucide-react';
import { NO_STATUS, type MenuStatus } from '@/lib/dashboard/menu-status';

const Context = createContext<MenuStatus>(NO_STATUS);
export const useMenuStatus = () => useContext(Context);
const REST = 20_000;

/** `stamp` is new each time the server draws the shell again, which happens after every save. */
export function MenuStatusProvider({ stamp, children }: { stamp: number; children: ReactNode }) {
  const pathname = usePathname();
  const [status, setStatus] = useState(NO_STATUS);
  const last = useRef(0);
  const look = useCallback(async (now = false) => {
    if (!now && Date.now() - last.current < REST) return;
    last.current = Date.now();
    try {
      const response = await fetch('/api/menu');
      if (!response.ok || !response.headers.get('content-type')?.includes('json')) return;
      const next = (await response.json()) as MenuStatus;
      setStatus(next);
      // The number on the app's own icon, where the system shows one.
      const badge = navigator as Navigator & { setAppBadge?: (count: number) => Promise<void>; clearAppBadge?: () => Promise<void> };
      await (next.total > 0 ? badge.setAppBadge?.(next.total) : badge.clearAppBadge?.())?.catch(() => {});
    } catch { last.current = 0; }
  }, []);
  useEffect(() => { void look(true); }, [look, stamp]);
  useEffect(() => { void look(); }, [look, pathname]);
  useEffect(() => {
    const back = () => { if (!document.hidden) void look(); };
    const news = (event: MessageEvent) => { if (event.data === 'rd-news') void look(true); };
    document.addEventListener('visibilitychange', back);
    navigator.serviceWorker?.addEventListener('message', news);
    return () => { document.removeEventListener('visibilitychange', back); navigator.serviceWorker?.removeEventListener('message', news); };
  }, [look]);
  return <Context.Provider value={status}>{children}</Context.Provider>;
}

const shown = (count: number) => (count > 99 ? '99+' : String(count));
/** How many things wait behind this. */
export function CountMark({ count, small = false }: { count: number; small?: boolean }) {
  return <span className={`inline-flex shrink-0 items-center justify-center rounded-full bg-danger font-semibold tabular-nums text-white ${small ? 'h-4 min-w-4 px-1 text-[0.625rem]' : 'h-5 min-w-5 px-1.5 text-xs'}`}><span aria-hidden="true">{shown(count)}</span><span className="sr-only">{`${count} menunggu`}</span></span>;
}
/** An orange triangle: this menu is not filled in completely yet. */
export function GapMark({ reason, small = false }: { reason: string; small?: boolean }) {
  return <span className="inline-flex shrink-0" title={reason}><TriangleAlert className={`fill-[#FFD9B0] text-[#E86A00] ${small ? 'size-3.5' : 'size-4'}`} strokeWidth={2.4} aria-hidden="true" /><span className="sr-only">{reason}</span></span>;
}
