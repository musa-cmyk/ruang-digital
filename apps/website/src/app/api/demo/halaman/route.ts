import type { NextRequest } from 'next/server';
import { getDemoPage, getShownDemoPage } from '@/lib/demo';
import { isLinkToken } from '@/lib/quotation';
import { UUID, readOwnJson, reply } from '@/lib/visitor';

export const runtime = 'nodejs';
export const maxDuration = 15;

/** The page of a demo made by hand. As plain text: it only ever runs inside the closed frame of the demo. */
export async function POST(request: NextRequest) {
  const input = await readOwnJson(request, 500);
  try {
    const page = input && isLinkToken(input.token) ? await getDemoPage(input.token) : input && UUID.test(String(input.id)) ? await getShownDemoPage(String(input.id)) : null;
    return page ? new Response(page, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'private, no-store' } }) : reply(404, { message: 'Demonya tidak ada.' });
  } catch (error) { console.error('demo_page_failed', error instanceof Error ? error.message : 'unknown'); return reply(503, { message: 'Demonya belum bisa dibuka.' }); }
}
