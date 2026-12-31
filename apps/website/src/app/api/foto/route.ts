import type { NextRequest } from 'next/server';
import { PHOTO_IDS, photoCopy } from '@/lib/photo';
import { reply } from '@/lib/visitor';

export const runtime = 'nodejs';
export const maxDuration = 60;
const STEP = 12;

/** Keeps a copy of the next dozen photos. Only photos of our own models, and one that is already kept is skipped, so anyone may knock. */
export async function GET(request: NextRequest) {
  const from = Math.max(0, Math.trunc(Number(request.nextUrl.searchParams.get('dari')) || 0)), part = PHOTO_IDS.slice(from, from + STEP);
  const done = await Promise.all(part.map(async (id) => ((await photoCopy(id, true).catch(() => null)) === 'KEPT' ? null : id)));
  return reply(200, { dari: from, sampai: from + part.length, semua: PHOTO_IDS.length, belum: done.filter(Boolean) });
}
