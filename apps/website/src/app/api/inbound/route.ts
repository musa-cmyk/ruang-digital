import { after, NextResponse, type NextRequest } from 'next/server';
import { serviceLabel, validateWebsiteInquiry } from '@ruang-digital/business';
import { saveInquiry } from '@/lib/inbound';
import { getTracking, markSure } from '@/lib/order';
import { CONTROL_URL, notifyOwner } from '@/lib/notify';
import { turnedAway } from '@/lib/robot';
import { anonymous } from '@/lib/visitor';

export const runtime = 'nodejs';
export const maxDuration = 15;
const MAX_BYTES = 16_000;
const reply = (status: number, body: object) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin');
  let sameSite = false;
  try { sameSite = !!origin && new URL(origin).host === request.headers.get('host'); } catch { /* malformed origin */ }
  if (!sameSite) return reply(403, { message: 'Kirim form langsung dari situs Ruang Digital.' });
  if (!request.headers.get('content-type')?.startsWith('application/json')) return reply(415, { message: 'Format kiriman tidak didukung.' });
  if (Number(request.headers.get('content-length') ?? 0) > MAX_BYTES) return reply(413, { message: 'Kiriman terlalu besar.' });
  let input: unknown;
  try {
    const raw = await request.text();
    if (Buffer.byteLength(raw) > MAX_BYTES) return reply(413, { message: 'Kiriman terlalu besar.' });
    input = JSON.parse(raw);
  } catch { return reply(400, { message: 'Isi form tidak terbaca.' }); }
  // Honeypot: people never see this field, so a filled one is discarded silently.
  if (input && typeof input === 'object' && (input as Record<string, unknown>).situs) return reply(200, { status: 'accepted' });
  // Someone who is sure leaves a name and number here, and tells the rest in the complete form.
  const sure = Boolean(input && typeof input === 'object' && (input as Record<string, unknown>).sure === true);
  const checked = validateWebsiteInquiry(sure ? { ...(input as object), message: 'Sudah yakin mau pesan. Formulir lengkapnya menyusul.' } : input);
  if (!checked.valid) return reply(422, { message: 'Ada isian yang perlu diperbaiki.', errors: checked.errors });
  const key = process.env.SUPABASE_SECRET_KEY;
  const outcome = key ? await saveInquiry(checked.value, anonymous(request, key).ip, (input as Record<string, unknown>).robot) : 'unavailable';
  if (outcome === 'AGAIN' || outcome === 'NETWORK' || outcome === 'UNPROVEN') return turnedAway(outcome)!;
  // Only what is needed to decide to open the inbox. The phone number and the story stay in the database.
  if (outcome === 'accepted') after(() => notifyOwner(`${sure ? 'Ada yang mau pesan dan sedang mengisi formulir lengkap:' : 'Permintaan baru dari'} ${checked.value.name}${checked.value.company ? ` (${checked.value.company})` : ''}.\nKebutuhan: ${serviceLabel(checked.value.service)}\nBuka: ${CONTROL_URL}/inbox`));
  if (outcome === 'accepted') return reply(200, { status: 'accepted', track: await (sure ? markSure : getTracking)(checked.value.submissionId) });
  if (outcome === 'rate_limited') return reply(429, { message: 'Sudah terlalu banyak kiriman dalam satu jam terakhir.' });
  return reply(503, { message: 'Form belum bisa terkirim.' });
}
