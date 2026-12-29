import { after, type NextRequest } from 'next/server';
import { isPayWay, rupiah } from '@ruang-digital/business';
import { isInvoiceToken } from '@/lib/invoice';
import { CONTROL_URL, notifyOwner } from '@/lib/notify';
import { claimPurchase } from '@/lib/purchase';
import { readOwnJson, reply } from '@/lib/visitor';

export const runtime = 'nodejs';
export const maxDuration = 15;

/** The buyer says he has paid. It opens nothing by itself: the owner looks for the amount in his account first. */
export async function POST(request: NextRequest) {
  const input = await readOwnJson(request, 400);
  if (!input || !isInvoiceToken(input.token) || !isPayWay(input.lewat)) return reply(400, { message: 'Pilih dulu kamu membayar lewat apa.' });
  const way = input.lewat;
  try {
    const claimed = await claimPurchase(input.token, way);
    if (claimed.status === 'UNKNOWN' || claimed.status === 'CANCELLED') return reply(404, { message: 'Pesanan ini sudah tidak ada. Hubungi kami lewat WhatsApp.' });
    if (claimed.status === 'NEW') after(() => notifyOwner(`Pembelian nomor ${claimed.number}: pembeli bilang sudah membayar.\nCari ${rupiah(claimed.amount)} di ${way === 'BANK' ? 'rekening bank' : way}.\nKalau sudah masuk, tekan "Uang sudah masuk" di ${CONTROL_URL}/sales/orders`));
    return reply(200, { status: 'ok' });
  } catch (error) { console.error('purchase_claim_failed', error instanceof Error ? error.message : 'unknown'); return reply(503, { message: 'Belum terkirim. Coba tekan sekali lagi.' }); }
}
