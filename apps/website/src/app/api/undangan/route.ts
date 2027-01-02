import { after, type NextRequest } from 'next/server';
import { invitationSlug, isInvitationModel, KIND_CODES, kindOfModel, modelOf, planOf, priceBook, readInvitation, rupiah } from '@ruang-digital/business';
import { saveInvitation, type SaveOutcome } from '@/lib/invitation';
import { CONTROL_URL, notifyOwner } from '@/lib/notify';
import { getPrices } from '@/lib/prices';
import { isLinkToken } from '@/lib/quotation';
import { enterForm, turnedAway } from '@/lib/robot';
import { UUID, anonymous, readOwnJson, reply } from '@/lib/visitor';

export const runtime = 'nodejs';
export const maxDuration = 15;

/** Makes an invitation, or changes the one behind the edit link. Sending twice makes only one. */
export async function POST(request: NextRequest) {
  const key = process.env.SUPABASE_SECRET_KEY;
  const input = await readOwnJson(request, 20_000);
  const token = input?.token ?? null;
  if (!input || !(token === null ? UUID.test(String(input.submission)) : isLinkToken(token))) return reply(400, { message: 'Isi formulir tidak terbaca. Muat ulang halaman.' });
  const plan = planOf(typeof input.plan === 'string' ? input.plan : null);
  if (!plan?.open || (plan.id !== 'FREE' && plan.id !== 'BASIC') || !isInvitationModel(input.model)) return reply(422, { message: 'Pilih paket dan modelnya dulu.' });
  if (plan.id === 'FREE' && !modelOf(input.model).free) return reply(422, { message: 'Model ini mulai dari paket Basic.' });
  const read = readInvitation(input.data, kindOfModel(input.model));
  if (!read.valid) return reply(422, { message: read.message, field: read.field });
  let outcome: SaveOutcome;
  try {
    if (!key) throw new Error('database_not_configured');
    const { ip } = anonymous(request, key);
    // The secret edit link is proof enough for a change.
    const away = token === null ? turnedAway(await enterForm('INVITATION', String(input.submission), ip, input.robot)) : null;
    if (away) return away;
    outcome = await saveInvitation({ token: token as string | null, submission: token ? null : String(input.submission), kind: KIND_CODES[kindOfModel(input.model)], model: input.model, wanted: plan.id, slug: invitationSlug(read.value), data: read.value, ip });
  } catch (error) { console.error('invitation_failed', error instanceof Error ? error.message : 'unknown'); return reply(503, { message: 'Undangan belum tersimpan.' }); }
  if (outcome.status === 'RATE_LIMITED') return reply(429, { message: 'Hari ini sudah banyak undangan dibuat dari jaringanmu. Coba lagi besok.' });
  if (outcome.status === 'HIDDEN') return reply(409, { message: 'Undangan ini sedang kami tutup. Hubungi kami lewat WhatsApp.' });
  if (outcome.status !== 'OK') return reply(404, { message: 'Undangan ini tidak ditemukan atau masa tayangnya sudah habis.' });
  // The number is enough. Names and places stay in the database.
  const made = outcome;
  if (made.is_new) after(async () => notifyOwner(`${made.wanted === 'FREE' ? `Undangan gratis baru: U-${made.number}.` : `Undangan ${plan.name} U-${made.number} menunggu pembayaran ${rupiah(priceBook(await getPrices())(`UNDANGAN-${plan.id}`).price)}.`}\nLihat di ${CONTROL_URL}/sales/invitations`));
  return reply(200, { token: made.token, slug: made.slug });
}
