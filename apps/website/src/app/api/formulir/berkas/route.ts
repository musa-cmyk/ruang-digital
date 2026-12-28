import type { NextRequest } from 'next/server';
import { openUpload, removeUpload } from '@/lib/order-form';
import { isLinkToken } from '@/lib/quotation';
import { readOwnJson, reply } from '@/lib/visitor';

export const runtime = 'nodejs';
export const maxDuration = 15;

/** Gives a place for one new file, or removes one the client no longer wants to send. */
export async function POST(request: NextRequest) {
  const input = await readOwnJson(request, 2_000);
  if (!input || typeof input.token !== 'string' || !isLinkToken(input.token)) return reply(400, { message: 'Berkasnya tidak terbaca. Muat ulang halaman.' });
  try {
    if (typeof input.remove === 'string') return (await removeUpload(input.token, input.remove)) ? reply(200, { status: 'removed' }) : reply(409, { message: 'Berkasnya belum terhapus. Coba lagi.' });
    const result = await openUpload(input.token, String(input.name ?? ''), Number(input.size));
    return 'problem' in result ? reply(result.status, { message: result.problem }) : reply(200, result);
  } catch (error) {
    console.error('order_file_failed', error instanceof Error ? error.message : 'unknown');
    return reply(503, { message: 'Berkas belum bisa diunggah. Coba lagi, atau kirim lewat WhatsApp.' });
  }
}
