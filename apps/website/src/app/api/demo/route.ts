import { after, type NextRequest } from 'next/server';
import { canDemo, demoTitle, findModel, normalizePhone, readEmail, tidyName } from '@ruang-digital/business';
import { lineUpDemoLink, sendClientMail } from '@/lib/client-mail';
import { createDemo } from '@/lib/demo';
import { CONTROL_URL, notifyOwner } from '@/lib/notify';
import { enterForm, turnedAway } from '@/lib/robot';
import { UUID, anonymous, readOwnJson, reply } from '@/lib/visitor';

export const runtime = 'nodejs';
export const maxDuration = 30;

const day = (value: string) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', timeZone: 'Asia/Jakarta' }).format(new Date(value));
const story = (value: unknown, most: number) => (typeof value === 'string' ? value.replace(/\r/g, '').replace(/[^\S\n]+/g, ' ').trim().slice(0, most) : '');

/** Makes a demo, or takes the request for one made by hand. Sending twice makes only one. */
export async function POST(request: NextRequest) {
  const key = process.env.SUPABASE_SECRET_KEY;
  const input = await readOwnJson(request, 8000);
  if (!input || !UUID.test(String(input.submission))) return reply(400, { message: 'Isinya tidak terbaca. Muat ulang halaman.' });
  // People never see this field, so only a machine fills it in.
  if (typeof input.situs === 'string' && input.situs) return reply(200, { token: '' });
  const custom = input.jenis === 'khusus', business = tidyName(input.usaha), town = tidyName(input.kota), title = input.judul ? tidyName(input.judul, 60) : null;
  const phone = typeof input.wa === 'string' ? normalizePhone(input.wa) : null, email = readEmail(input.email), told = story(input.cerita, 2000), refs = story(input.acuan, 600);
  const model = canDemo(String(input.model)) ? findModel(String(input.model))! : null;
  if (!custom && !model) return reply(422, { field: 'model', message: 'Pilih modelnya dulu.' });
  if (!business) return reply(422, { field: 'usaha', message: 'Tulis nama usahamu, 2 sampai 28 huruf, tanpa alamat situs.' });
  if (!town) return reply(422, { field: 'kota', message: 'Tulis kotamu, 2 sampai 28 huruf.' });
  if (input.judul && !title) return reply(422, { field: 'judul', message: 'Kalimat pembukanya paling panjang 60 huruf, tanpa alamat situs.' });
  if (custom && told.length < 20) return reply(422, { field: 'cerita', message: 'Ceritakan sedikit lebih lengkap, supaya demonya pas.' });
  if (!phone) return reply(422, { field: 'wa', message: 'Nomor WhatsApp-nya belum benar.' });
  if (!email) return reply(422, { field: 'email', message: 'Tulis emailmu. Tautan demonya dikirim ke sana.' });
  try {
    if (!key) throw new Error('database_not_configured');
    const { ip } = anonymous(request, key), away = turnedAway(await enterForm('DEMO', String(input.submission), ip, input.robot));
    if (away) return away;
    const made = await createDemo({ submission: String(input.submission), kind: custom ? 'CUSTOM' : 'AUTO', model: model?.code ?? null, business, town, headline: !custom && model && demoTitle(model) ? title : null, phone, email, story: custom ? told : null, refs: custom ? refs || null : null, mayShow: input.pajang === true, ip });
    if (made.status === 'LIMIT') return reply(429, { message: `Tiga demomu bulan ini sudah terpakai. Kamu bisa membuat lagi mulai ${day(made.again)}. Kalau sudah ada yang cocok, kabari kami lewat WhatsApp.` });
    if (made.status !== 'OK') return reply(429, { message: 'Hari ini sudah banyak demo dari jaringanmu. Coba lagi besok, atau hubungi kami lewat WhatsApp.' });
    let letter: string | null = null;
    if (made.is_new) {
      after(() => notifyOwner(custom ? `Minta demo khusus: ${business}, ${town}.\nBaca ceritanya, lalu buatkan.\nBuka: ${CONTROL_URL}/sales/demos` : `Demo baru: ${business}, ${town}.\nModel ${model!.code}, ${model!.name}. Sudah jadi sendiri.\nBuka: ${CONTROL_URL}/sales/demos`));
      letter = custom ? null : await lineUpDemoLink(made.token);
      if (letter) after(() => sendClientMail(letter!).catch((error) => console.error('demo_mail_failed', error instanceof Error ? error.message : 'unknown')));
    }
    // Without a letter the page asks him to keep the link himself.
    return reply(200, { token: made.token, ...(custom || letter || !made.is_new ? {} : { keep: true }) });
  } catch (error) { console.error('demo_failed', error instanceof Error ? error.message : 'unknown'); return reply(503, { message: 'Demonya belum tersimpan. Coba lagi sebentar.' }); }
}
