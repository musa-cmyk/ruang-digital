import { NextResponse, type NextRequest } from 'next/server';
import { callDatabase } from '@/lib/database';
import { isInvoiceToken } from '@/lib/invoice';
import { createPaymentPage, gatewayConfig } from '@/lib/midtrans';
import { SITE } from '@/lib/site';

export const runtime = 'nodejs';
export const maxDuration = 30;

interface Attempt { order_id: string; amount: number; redirect_url: string | null; invoice_number: string; client_name: string; client_email: string | null; client_phone: string | null }

/** Opens the Midtrans payment page for the invoice balance. The amount always comes from the database. */
export async function POST(request: NextRequest) {
  const token = (await request.formData().catch(() => null))?.get('token');
  if (!isInvoiceToken(token)) return NextResponse.json({ message: 'Tautan invoice tidak valid.' }, { status: 400 });
  const page = `${SITE.url}/bayar/${token}`;
  const config = gatewayConfig();
  if (!config) return NextResponse.redirect(`${page}?gagal=1`, 303);
  try {
    const attempt = await callDatabase<Attempt>('begin_gateway_payment', { p_token: token, p_environment: config.environment });
    if (attempt.redirect_url) return NextResponse.redirect(attempt.redirect_url, 303);
    const url = await createPaymentPage(config, {
      orderId: attempt.order_id, amount: Number(attempt.amount), description: `Invoice ${attempt.invoice_number}`,
      clientName: attempt.client_name, clientEmail: attempt.client_email, clientPhone: attempt.client_phone,
      finishUrl: `${page}?selesai=1`, notificationUrl: `${SITE.url}/api/midtrans`,
    });
    await callDatabase('attach_gateway_page', { p_order_id: attempt.order_id, p_redirect_url: url });
    return NextResponse.redirect(url, 303);
  } catch (error) {
    console.error('gateway_start_failed', error instanceof Error ? error.message : 'unknown');
    return NextResponse.redirect(`${page}?gagal=1`, 303);
  }
}
