import type { NextRequest } from 'next/server';
import { PHOTO_BYTES, PHOTO_PLACES, type PhotoPlace } from '@ruang-digital/business';
import { getPhoto, savePhoto } from '@/lib/invitation';
import { isLinkToken } from '@/lib/quotation';
import { readOwnJson, reply } from '@/lib/visitor';

export const runtime = 'nodejs';
export const maxDuration = 15;
/** The first characters of a real picture; the name of a file proves nothing. */
const kind = (body: string) => (body.startsWith('/9j/') ? 'image/jpeg' : body.startsWith('UklGR') && Buffer.from(body.slice(0, 16), 'base64').toString('latin1').endsWith('WEBP') ? 'image/webp' : null);

/** Saves, removes or (with `read`) returns one photo. The edit link travels in the message, never in an address. */
export async function POST(request: NextRequest) {
  const input = await readOwnJson(request, Math.ceil((PHOTO_BYTES * 4) / 3) + 400);
  if (!input || !isLinkToken(input.token) || typeof input.place !== 'string' || !(input.place in PHOTO_PLACES)) return reply(400, { message: 'Fotonya tidak terbaca. Coba pilih lagi.' });
  const place = input.place as PhotoPlace;
  try {
    if (input.read === true) { const photo = await getPhoto(null, input.token, place); return photo ? reply(200, { image: `data:${photo.mime};base64,${photo.body}` }) : reply(404, { message: 'Fotonya tidak ada.' }); }
    const image = input.image ?? null;
    if (image !== null && (typeof image !== 'string' || !/^[A-Za-z0-9+/]+=*$/.test(image) || !kind(image))) return reply(422, { message: 'Berkas ini bukan foto yang bisa dipakai.' });
    const saved = await savePhoto(input.token, place, image && kind(image), image);
    if (saved.status === 'OK') return reply(200, { version: saved.version ?? null });
    if (saved.status === 'NOT_IN_PLAN') return reply(422, { message: 'Foto ini mulai dari paket Basic.' });
    if (saved.status === 'FULL') return reply(409, { message: 'Tempat fotonya sedang penuh. Hubungi kami lewat WhatsApp.' });
    return reply(404, { message: 'Undangan ini tidak ditemukan atau masa tayangnya sudah habis.' });
  } catch (error) { console.error('invitation_photo_failed', error instanceof Error ? error.message : 'unknown'); return reply(503, { message: 'Fotonya belum tersimpan. Coba lagi sebentar.' }); }
}
