import { after, type NextRequest } from 'next/server';
import { normalizePhone, priceBook, readEmail, rupiah, templateOrder, type PurchaseTier } from '@ruang-digital/business';
import { CONTROL_URL, notifyOwner } from '@/lib/notify';
import { getPrices } from '@/lib/prices';
import { startPurchase } from '@/lib/purchase';
import { enterForm, turnedAway } from '@/lib/robot';
import { UUID, anonymous, readOwnJson, reply } from '@/lib/visitor';

export const runtime = 'nodejs';
export const maxDuration = 15;

/** Starts a purchase. The price is worked out here again; the one the visitor saw is only compared with it. Sending twice makes only one. */
export async function POST(request: NextRequest) {
  const key = process.env.SUPABASE_SECRET_KEY;
  const input = await readOwnJson(request, 4000);
  if (!input || !UUID.test(String(input.submission)) || !Array.isArray(input.kode)) return reply(400, { message: 'Pesanannya tidak terbaca. Muat ulang halaman.' });
  const name = typeof input.nama === 'string' ? input.nama.replace(/\s+/g, ' ').trim() : '', email = readEmail(input.email), number = typeof input.wa === 'string' ? input.wa.trim() : '', phone = number ? normalizePhone(number) : '';
  if (name.length < 2 || name.length > 80) return reply(422, { field: 'nama', message: 'Tulis namamu, 2 sampai 80 huruf.' });
  if (!email) return reply(422, { field: 'email', message: 'Tulis emailmu. Invoice dan unduhannya dikirim ke sana.' });
  if (phone === null) return reply(422, { field: 'wa', message: 'Nomor WhatsApp-nya belum benar. Boleh juga dikosongkan.' });
  const pack: PurchaseTier = input.paket === 'ALL' || input.paket === 'HALF' ? input.paket : 'ONE';
  try {
    if (!key) throw new Error('database_not_configured');
    const order = templateOrder(input.kode.filter((code) => typeof code === 'string').slice(0, 200) as string[], pack, priceBook(await getPrices()));
    if (!order) return reply(422, { message: 'Pilih templatenya dulu.' });
    if (order.price !== input.harga) return reply(409, { message: `Harganya baru berubah menjadi ${rupiah(order.price)}. Muat ulang halaman, lalu pesan lagi.` });
    const { ip } = anonymous(request, key), away = turnedAway(await enterForm('PURCHASE', String(input.submission), ip, input.robot));
    if (away) return away;
    const made = await startPurchase({ submission: String(input.submission), name, phone, email, title: order.title, codes: order.codes, all: order.all, price: order.price, items: order.items, ip });
    if (made.status !== 'OK') return reply(429, { message: 'Hari ini sudah banyak pesanan dari jaringanmu. Coba lagi besok, atau hubungi kami lewat WhatsApp.' });
    if (made.is_new) after(() => notifyOwner(`Pesanan baru nomor ${made.number} dari ${name}: ${order.title}.\nHarga ${rupiah(order.price)}, belum dibayar.\nLihat di ${CONTROL_URL}/sales/orders`));
    return reply(200, { token: made.token });
  } catch (error) { console.error('purchase_failed', error instanceof Error ? error.message : 'unknown'); return reply(503, { message: 'Pesanannya belum tersimpan. Coba lagi sebentar.' }); }
}
