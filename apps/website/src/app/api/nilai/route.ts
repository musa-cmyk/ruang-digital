import type { NextRequest } from 'next/server';
import { callDatabase } from '@/lib/database';
import { UUID, anonymous, readOwnJson, reply } from '@/lib/visitor';

export const runtime = 'nodejs';
type Outcome = { status: 'OK' | 'RATE_LIMITED' | 'UNKNOWN'; rating?: number | null; rating_count?: number; likes?: number };

/** Stars and thumbs for one work. The whole opinion is sent each time, so repeating a request changes nothing. */
export async function POST(request: NextRequest) {
  const key = process.env.SUPABASE_SECRET_KEY;
  const input = await readOwnJson(request, 300);
  const stars = input?.stars ?? null, vote = input?.vote ?? null;
  if (!key || !input || !UUID.test(String(input.item)) || !UUID.test(String(input.who)) || !(stars === null || [1, 2, 3, 4, 5].includes(stars as number)) || !(vote === null || vote === 1 || vote === -1)) return reply(400, { message: 'Nilainya tidak terbaca.' });
  const { code, ip } = anonymous(request, key);
  try {
    const { status, ...score } = await callDatabase<Outcome>('rate_work', { p_item: input.item, p_visitor: code(`nilai|${String(input.who)}`), p_ip_hash: ip, p_stars: stars, p_vote: vote });
    if (status === 'RATE_LIMITED') return reply(429, { message: 'Hari ini sudah banyak nilai dari jaringanmu. Coba lagi besok.' });
    if (status !== 'OK') return reply(404, { message: 'Karya ini sudah tidak tampil.' });
    return reply(200, score);
  } catch (error) {
    console.error('rating_failed', error instanceof Error ? error.message : 'unknown');
    return reply(503, { message: 'Nilaimu belum tersimpan. Coba lagi sebentar.' });
  }
}
