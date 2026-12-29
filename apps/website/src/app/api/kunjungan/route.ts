import { createHmac } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { callDatabase } from '@/lib/database';
import { getWorks } from '@/lib/portfolio';
import { getProducts } from '@/lib/store';

export const runtime = 'nodejs';
const PAGES = ['/', '/portfolio', '/services', '/etalase', '/boxqu', '/request', '/contact', '/ulasan', '/privasi', '/undangan/buat'];
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|headless|lighthouse|monitor|curl|python|wget/i;
const done = () => new NextResponse(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });

/** Counts one visitor per page per day. The code that tells visitors apart changes daily and is deleted the next day. */
export async function POST(request: NextRequest) {
  const key = process.env.SUPABASE_SECRET_KEY;
  const agent = request.headers.get('user-agent') ?? '';
  let sameSite = false;
  try { sameSite = new URL(request.headers.get('origin') ?? '').host === request.headers.get('host'); } catch { /* malformed origin */ }
  if (!key || !sameSite || !agent || BOT.test(agent) || Number(request.headers.get('content-length') ?? 0) > 200) return done();
  try {
    const path = (await request.text()).slice(0, 120);
    const slug = /^(?:\/portfolio|klik)\/([a-z0-9-]+)$/.exec(path)?.[1];
    const product = /^(?:\/etalase\/|klik\/beli-)([a-z0-9-]+)$/.exec(path)?.[1];
    const known = PAGES.includes(path) || (product && (await getProducts()).some((item) => item.slug === product)) || (slug && (await getWorks()).some((work) => work.slug === slug));
    if (!known) return done();
    const ip = request.headers.get('x-real-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
    const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
    await callDatabase('record_site_visit', { p_path: path, p_visitor: createHmac('sha256', key).update(`${day}|${ip}|${agent}`).digest('hex') });
  } catch (error) { console.error('visit_not_counted', error instanceof Error ? error.message : 'unknown'); }
  return done();
}
