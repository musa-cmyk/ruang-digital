'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

/** Links this browser has seen, so a client who loses the message still finds the order. Nothing is sent anywhere. */
const KEY = 'rd-pesanan';
interface Saved { token: string; title: string; /** A purchase has a page of its own. */ buy?: boolean; /** And so has a demo. */ at?: 'demo' }
function read(): Saved[] { try { const list = JSON.parse(localStorage.getItem(KEY) ?? '[]') as unknown; return Array.isArray(list) ? list.filter((item): item is Saved => /^[0-9a-f]{64}$/.test(item?.token) && typeof item?.title === 'string') : []; } catch { return []; } }
export function rememberOrder(token: string, title: string, kind: boolean | 'demo' = false) { try { localStorage.setItem(KEY, JSON.stringify([{ token, title, ...(kind === 'demo' ? { at: kind } : kind && { buy: true }) }, ...read().filter((item) => item.token !== token)].slice(0, 10))); } catch { /* the link in the message still works */ } }

export function RememberOrder({ token, title, buy, at }: Saved) { useEffect(() => rememberOrder(token, title, at ?? buy), [token, title, buy, at]); return null; }

export function SavedOrders({ children }: { children: React.ReactNode }) {
  const [orders, setOrders] = useState<Saved[]>([]);
  useEffect(() => setOrders(read()), []);
  if (orders.length === 0) return children;
  return <ul className="saved-orders">{orders.map((item) => <li key={item.token}><Link href={`/${item.at ?? (item.buy ? 'beli' : 'pesanan')}/${item.token}`} prefetch={false}><strong>{item.title}</strong><span>{item.at ? 'Buka demonya' : item.buy ? 'Buka pembeliannya' : 'Lihat progresnya'}</span></Link></li>)}</ul>;
}

export function CopyLink({ path }: { path: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const link = () => new URL(path, location.origin).href;
  return (
    <>
      <button type="button" className="button water button-line" onClick={async () => { try { await navigator.clipboard.writeText(link()); setState('copied'); } catch { setState('failed'); } }}>{state === 'copied' ? 'Tautan tersalin' : 'Salin tautan'}</button>
      {state === 'failed' && <p role="alert" className="copy-failed">Belum bisa menyalin. Buka pesanannya, lalu simpan alamat halamannya.</p>}
    </>
  );
}
