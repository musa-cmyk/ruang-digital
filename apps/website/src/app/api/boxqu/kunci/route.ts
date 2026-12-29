import type { NextRequest } from 'next/server';
import { boxPicture, fileAddress, openBox, readKey, takeFromBox } from '@/lib/boxqu';
import { anonymous, readOwnJson, reply } from '@/lib/visitor';

export const runtime = 'nodejs';
const WRONG = 'Kunci ini tidak cocok atau sudah ditutup. Periksa lagi hurufnya.', MANY = 'Terlalu banyak percobaan. Coba lagi satu jam lagi.';

/** Opens the room with a key, or hands over one file from it. A free file needs no key. The key travels in the message, never in an address. */
export async function POST(request: NextRequest) {
  const input = await readOwnJson(request, 400);
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!input) return reply(400, { message: 'Permintaannya tidak terbaca.' });
  const free = input.kunci === null && typeof input.kode === 'string', key = free ? null : readKey(input.kunci);
  if (!key && !free) return reply(422, { message: 'Kuncinya 12 huruf dan angka, misalnya K7MQ-2XWP-9HTD.' });
  try {
    if (!secret) throw new Error('database_not_configured');
    const { ip } = anonymous(request, secret);
    if (typeof input.kode === 'string') {
      if (!/^[A-Z]{1,4}-\d{1,5}$/.test(input.kode)) return reply(422, { message: 'Isinya tidak ditemukan.' });
      const taken = await takeFromBox(key, input.kode, ip);
      if (taken.status !== 'OK') return reply(taken.status === 'RATE_LIMITED' ? 429 : 404, { message: taken.status === 'RATE_LIMITED' ? MANY : taken.status === 'UNKNOWN' ? WRONG : taken.status === 'USED_UP' ? 'Kunci ini sudah terlalu sering dipakai. Hubungi kami lewat WhatsApp.' : 'Berkasnya belum ada di gudang. Hubungi kami lewat WhatsApp.' });
      return reply(200, { url: await fileAddress(taken.path, taken.name) });
    }
    const room = await openBox(key!, ip);
    if (room.status !== 'OK') return reply(room.status === 'RATE_LIMITED' ? 429 : 404, { message: room.status === 'RATE_LIMITED' ? MANY : WRONG });
    return reply(200, { key, holder: room.holder, number: room.number, items: room.items.map((item) => ({ code: item.code, title: item.title, note: item.summary, picture: boxPicture(item), link: item.link, size: item.size, ready: item.ready })) });
  } catch (error) { console.error('box_failed', error instanceof Error ? error.message : 'unknown'); return reply(503, { message: 'Gudangnya belum bisa dibuka. Coba lagi sebentar.' }); }
}
