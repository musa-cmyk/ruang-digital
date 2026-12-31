import { after, type NextRequest } from 'next/server';
import { chooseDemo } from '@/lib/demo';
import { CONTROL_URL, notifyOwner } from '@/lib/notify';
import { isLinkToken } from '@/lib/quotation';
import { readOwnJson, reply } from '@/lib/visitor';

export const runtime = 'nodejs';
export const maxDuration = 15;

export async function POST(request: NextRequest) {
  const input = await readOwnJson(request, 500);
  if (!input || !isLinkToken(input.token) || (input.pilih !== 'FREE' && input.pilih !== 'PAID')) return reply(400, { message: 'Pilihannya tidak terbaca. Muat ulang halaman.' });
  const choice = input.pilih;
  try {
    const demo = await chooseDemo(input.token, choice);
    if (!demo) return reply(404, { message: 'Demo ini sudah tidak aktif. Kabari kami lewat WhatsApp.' });
    if (demo.is_new) after(() => notifyOwner(`${demo.business} cocok dengan demonya${demo.model ? ` (${demo.model})` : ''}.\nPilih yang ${choice === 'FREE' ? 'gratis' : 'berbayar'}. Hubungi selagi hangat.\nBuka: ${CONTROL_URL}/sales/demos`));
    return reply(200, { status: 'OK', number: demo.number });
  } catch (error) { console.error('demo_choice_failed', error instanceof Error ? error.message : 'unknown'); return reply(503, { message: 'Belum tercatat. Coba lagi sebentar.' }); }
}
