import type { NextRequest } from 'next/server';
import { openDemoUpload } from '@/lib/demo';
import { isLinkToken } from '@/lib/quotation';
import { readOwnJson, reply } from '@/lib/visitor';

export const runtime = 'nodejs';
export const maxDuration = 15;

/** Gives a place for one picture that belongs to a demo made by hand. */
export async function POST(request: NextRequest) {
  const input = await readOwnJson(request, 2_000);
  if (!input || !isLinkToken(input.token)) return reply(400, { message: 'Fotonya tidak terbaca. Kirim lewat WhatsApp saja.' });
  try { const result = await openDemoUpload(input.token, String(input.name ?? ''), Number(input.size)); return 'problem' in result ? reply(result.status, { message: result.problem }) : reply(200, result); }
  catch (error) { console.error('demo_file_failed', error instanceof Error ? error.message : 'unknown'); return reply(503, { message: 'Fotonya belum terunggah. Kirim lewat WhatsApp saja.' }); }
}
