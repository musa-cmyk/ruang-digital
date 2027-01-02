import { after, type NextRequest } from 'next/server';
import { callDatabase } from '@/lib/database';
import { CONTROL_URL, notifyOwner } from '@/lib/notify';
import { getWorks } from '@/lib/portfolio';
import { enterForm, turnedAway } from '@/lib/robot';
import { UUID, anonymous, readOwnJson, reply } from '@/lib/visitor';

export const runtime = 'nodejs';

/** A wish or a problem with one of the free works. Read by the owner only, never shown on the site. */
export async function POST(request: NextRequest) {
  const key = process.env.SUPABASE_SECRET_KEY;
  const input = await readOwnJson(request, 6000);
  if (!key || !input || !UUID.test(String(input.item)) || !UUID.test(String(input.id))) return reply(400, { message: 'Masukannya tidak terbaca. Muat ulang halaman, lalu coba lagi.' });
  // Honeypot: people never see this field, so a filled one is discarded silently.
  if (input.situs) return reply(200, {});
  const message = String(input.message ?? '').replace(/\r\n/g, '\n').trim();
  const name = String(input.name ?? '').replace(/\s+/g, ' ').trim();
  if (message.length < 5 || message.length > 600 || name.length > 60) return reply(422, { message: 'Tulis masukannya 5 sampai 600 huruf.' });
  try {
    const { ip } = anonymous(request, key), away = turnedAway(await enterForm('FEEDBACK', String(input.id), ip, input.robot));
    if (away) return away;
    const outcome = await callDatabase<'ACCEPTED' | 'RATE_LIMITED' | 'UNKNOWN'>('submit_work_feedback', { p_submission_id: input.id, p_item: input.item, p_name: name, p_message: message, p_ip_hash: ip });
    if (outcome === 'RATE_LIMITED') return reply(429, { message: 'Hari ini sudah banyak masukan dari jaringanmu. Coba lagi besok.' });
    if (outcome !== 'ACCEPTED') return reply(404, { message: 'Karya ini sudah tidak menerima masukan.' });
    after(async () => {
      const title = (await getWorks().catch(() => [])).find((work) => work.id === input.item)?.title;
      await notifyOwner(`Masukan baru${title ? ` untuk ${title}` : ''}${name ? ` dari ${name}` : ''}.\nBuka: ${CONTROL_URL}/projects/portfolio`);
    });
    return reply(200, {});
  } catch (error) {
    console.error('feedback_failed', error instanceof Error ? error.message : 'unknown');
    return reply(503, { message: 'Belum terkirim. Tulisanmu masih ada di sini, coba lagi sebentar.' });
  }
}
