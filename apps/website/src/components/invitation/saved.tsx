'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

/** Edit links of invitations made in this browser, so nobody loses one by closing the page. Nothing is sent anywhere. */
const KEY = 'rd-undangan';
interface Saved { token: string; title: string }
function read(): Saved[] { try { const list = JSON.parse(localStorage.getItem(KEY) ?? '[]') as unknown; return Array.isArray(list) ? list.filter((item): item is Saved => /^[0-9a-f]{64}$/.test(item?.token) && typeof item?.title === 'string') : []; } catch { return []; } }
export function rememberInvitation(token: string, title: string) { try { localStorage.setItem(KEY, JSON.stringify([{ token, title }, ...read().filter((item) => item.token !== token)].slice(0, 10))); } catch { /* the link on the page still works */ } }

export function SavedInvitations() {
  const [saved, setSaved] = useState<Saved[]>([]);
  useEffect(() => setSaved(read()), []);
  if (saved.length === 0) return null;
  return <ul className="maker-saved" aria-label="Undangan yang kamu buat di perangkat ini">{saved.map((item) => <li key={item.token}><Link href={`/undangan/ubah/${item.token}`} prefetch={false}><strong translate="no">{item.title}</strong><span>Buka</span></Link></li>)}</ul>;
}
