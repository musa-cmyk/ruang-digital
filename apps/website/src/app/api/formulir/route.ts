import { after, type NextRequest } from 'next/server';
import { readOrderForm } from '@ruang-digital/business';
import { thankForOrder } from '@/lib/client-mail';
import { CONTROL_URL, notifyOwner } from '@/lib/notify';
import { saveOrderForm, serviceName, type FormOutcome } from '@/lib/order-form';
import { isLinkToken } from '@/lib/quotation';
import { readOwnJson, reply } from '@/lib/visitor';

export const runtime = 'nodejs';
export const maxDuration = 30;

/** Sending the same form twice changes nothing, so the page may safely try again. */
export async function POST(request: NextRequest) {
  const input = await readOwnJson(request, 40_000);
  if (!input || typeof input.token !== 'string' || !isLinkToken(input.token)) return reply(400, { message: 'Isi formulir tidak terbaca. Muat ulang halaman.' });
  const form = readOrderForm(input);
  if (!form.valid) return reply(422, { message: form.message });
  let outcome: FormOutcome;
  try { outcome = await saveOrderForm(input.token, form.value); }
  catch (error) { console.error('order_form_failed', error instanceof Error ? error.message : 'unknown'); return reply(503, { message: 'Formulir belum bisa terkirim.' }); }
  if (outcome === 'UNKNOWN') return reply(404, { message: 'Tautan formulirnya tidak dikenal.' });
  if (outcome === 'LOCKED' || outcome === 'CLOSED') return reply(409, { message: 'Formulir ini sudah kami bahas, jadi perubahannya kita bicarakan lewat WhatsApp.' });
  if (outcome !== 'SAME') after(() => notifyOwner(`${outcome === 'NEW' ? 'Formulir lengkap masuk' : 'Klien mengubah formulirnya'}: ${serviceName(form.value.service)}.\nRancangannya sudah terisi${form.value.filesBy === 'whatsapp' ? ', berkasnya menyusul lewat WhatsApp' : ''}.\nBuka: ${CONTROL_URL}/sales/briefs`));
  if (outcome === 'NEW') after(() => thankForOrder(String(input.token)));
  return reply(200, { status: 'saved' });
}
