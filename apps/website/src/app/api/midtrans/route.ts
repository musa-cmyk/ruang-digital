import { NextResponse, type NextRequest } from 'next/server';
import { syncPayment } from '@/lib/invoice';
import { gatewayConfig, hasValidSignature } from '@/lib/midtrans';

export const runtime = 'nodejs';
export const maxDuration = 25;
const reply = (status: number, message: string) => NextResponse.json({ message }, { status, headers: { 'Cache-Control': 'no-store' } });

/** Midtrans payment notification. The signature proves the sender; the recorded state is read back from Midtrans. */
export async function POST(request: NextRequest) {
  const config = gatewayConfig();
  if (!config) return reply(503, 'Payment gateway is not configured.');
  const raw = await request.text();
  if (raw.length > 64_000) return reply(413, 'Too large.');
  let body: unknown;
  try { body = JSON.parse(raw); } catch { return reply(400, 'Invalid JSON.'); }
  if (!body || typeof body !== 'object' || !hasValidSignature(body as Record<string, unknown>, config.signatureKeys)) return reply(403, 'Invalid signature.');
  try {
    // Unknown orders are acknowledged: Midtrans sends sample ids from its dashboard test button.
    await syncPayment(config, (body as { order_id: string }).order_id);
    return reply(200, 'OK');
  } catch (error) {
    console.error('gateway_notification_failed', error instanceof Error ? error.message : 'unknown');
    return reply(503, 'Try again later.');
  }
}
