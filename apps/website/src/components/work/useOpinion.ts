'use client';

import { useSyncExternalStore } from 'react';
import { isOwnDevice } from '@/components/layout/VisitCounter';
import type { Work } from '@/lib/portfolio';

export interface Score { rating: number | null; rating_count: number; likes: number }
export interface Mine { stars: number | null; vote: 1 | -1 | null }
interface Entry { mine: Mine; score?: Score; at?: number; problem?: string }
interface Saved { who: string; works: Record<string, Entry> }

/** This browser's own opinions. The random code only makes sure one browser counts once and can change its mind. */
const KEY = 'rd-nilai';
const NOTHING: Entry = { mine: { stars: null, vote: null } };
/** Pages are kept for five minutes, so the newest score this browser received is used a little longer than that. */
const FRESH = 10 * 60_000;
const listeners = new Set<() => void>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();
const confirmed = new Map<string, Entry>();
let saved: Saved | undefined;

function read(): Saved {
  if (saved) return saved;
  try { const found = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Saved | null; if (found?.who && found.works) return (saved = found); } catch { /* starts empty */ }
  return (saved = { who: crypto.randomUUID(), works: {} });
}
function put(id: string, entry: Entry) {
  const now = read();
  saved = { ...now, works: { ...now.works, [id]: entry } };
  try { localStorage.setItem(KEY, JSON.stringify({ ...saved, works: Object.fromEntries(Object.entries(saved.works).map(([key, { problem: _, ...rest }]) => [key, rest])) })); } catch { /* lasts until the page is closed */ }
  listeners.forEach((listener) => listener());
}
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };

function guess(score: Score, before: Mine, after: Mine): Score {
  const total = (score.rating ?? 0) * score.rating_count - (before.stars ?? 0) + (after.stars ?? 0);
  const count = Math.max(0, score.rating_count - (before.stars ? 1 : 0) + (after.stars ? 1 : 0));
  return { rating: count ? Math.min(5, Math.max(1, Math.round((total / count) * 10) / 10)) : null, rating_count: count, likes: Math.max(0, score.likes - (before.vote === 1 ? 1 : 0) + (after.vote === 1 ? 1 : 0)) };
}

async function send(id: string) {
  const { mine } = read().works[id] ?? NOTHING;
  let problem = 'Nilaimu belum tersimpan. Periksa koneksi, lalu coba lagi.';
  try {
    const answer = await fetch('/api/nilai', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ who: read().who, item: id, ...mine }) });
    const body = (await answer.json()) as Score & { message?: string };
    if (timers.has(id)) return; // changed again meanwhile; the newer one is on its way
    if (answer.ok) { confirmed.delete(id); put(id, { mine, score: { rating: body.rating, rating_count: body.rating_count, likes: body.likes }, at: Date.now() }); return; }
    problem = body.message ?? problem;
  } catch { if (timers.has(id)) return; }
  put(id, { ...(confirmed.get(id) ?? NOTHING), problem });
  confirmed.delete(id);
}

export function useOpinion(work: Work) {
  const entry = useSyncExternalStore(subscribe, () => read().works[work.id] ?? NOTHING, () => NOTHING);
  const page: Score = { rating: work.rating ?? null, rating_count: work.rating_count ?? 0, likes: work.likes ?? 0 };
  const score = entry.score && entry.at && Date.now() - entry.at < FRESH ? entry.score : page;
  function change(next: Partial<Mine>) {
    if (isOwnDevice()) { put(work.id, { ...entry, problem: 'Ini perangkat pengelola, jadi nilainya tidak dihitung.' }); return; }
    const mine = { ...entry.mine, ...next };
    if (!confirmed.has(work.id)) confirmed.set(work.id, { ...entry, problem: undefined });
    put(work.id, { mine, score: guess(score, entry.mine, mine), at: Date.now() });
    clearTimeout(timers.get(work.id));
    timers.set(work.id, setTimeout(() => { timers.delete(work.id); void send(work.id); }, 450));
  }
  return { mine: entry.mine, score, problem: entry.problem, change };
}
