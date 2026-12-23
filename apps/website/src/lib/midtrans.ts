import { createHash, timingSafeEqual } from 'node:crypto';

export type GatewayEnvironment = 'SANDBOX' | 'PRODUCTION';
export type GatewayOutcome = 'PAID' | 'PENDING' | 'FAILED' | 'REFUNDED';

export interface MidtransStatus {
  order_id: string;
  status_code: string;
  gross_amount: string;
  transaction_status: string;
  transaction_id?: string;
  fraud_status?: string;
  payment_type?: string;
  transaction_time?: string;
  settlement_time?: string;
}

export interface GatewayConfig {
  serverKey: string;
  /** Keys that may sign notifications. Since 28 October 2026 Midtrans signs with a separate key; on older accounts it equals the server key. */
  signatureKeys: string[];
  environment: GatewayEnvironment;
}

export function gatewayConfig(): GatewayConfig | null {
  const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim();
  const signatureKey = process.env.MIDTRANS_SIGNATURE_KEY?.trim();
  const environment = process.env.MIDTRANS_ENVIRONMENT?.trim().toUpperCase();
  // Off until the owner names the environment, so a half-finished setup never shows clients a dead button.
  if (!serverKey || (environment !== 'SANDBOX' && environment !== 'PRODUCTION')) return null;
  return { serverKey, signatureKeys: signatureKey ? [signatureKey, serverKey] : [serverKey], environment };
}

const suffix = (config: GatewayConfig) => (config.environment === 'PRODUCTION' ? '' : '.sandbox');
const headers = (config: GatewayConfig) => ({ Accept: 'application/json', 'Content-Type': 'application/json', Authorization: `Basic ${Buffer.from(`${config.serverKey}:`).toString('base64')}` });

export function hasValidSignature(body: Record<string, unknown>, keys: string[]): boolean {
  const parts = [body.order_id, body.status_code, body.gross_amount];
  if (typeof body.signature_key !== 'string' || !parts.every((part) => typeof part === 'string')) return false;
  const received = Buffer.from(body.signature_key, 'hex');
  return keys.some((key) => {
    const expected = createHash('sha512').update(parts.join('') + key).digest();
    return received.length === expected.length && timingSafeEqual(received, expected);
  });
}

export function gatewayOutcome({ transaction_status: status, fraud_status: fraud }: Pick<MidtransStatus, 'transaction_status' | 'fraud_status'>): GatewayOutcome | null {
  switch (status) {
    case 'settlement':
    case 'capture':
      return !fraud || fraud === 'accept' ? 'PAID' : fraud === 'deny' ? 'FAILED' : 'PENDING';
    case 'pending':
    case 'authorize':
      return 'PENDING';
    case 'deny':
    case 'cancel':
    case 'expire':
    case 'failure':
      return 'FAILED';
    case 'refund':
    case 'chargeback':
      return 'REFUNDED';
    default:
      return null; // Partial refunds and unknown states need the owner; they never change money by themselves.
  }
}

/** Midtrans times are Jakarta local time without an offset. */
export function gatewayTime(status: Pick<MidtransStatus, 'settlement_time' | 'transaction_time'>): string | null {
  const value = status.settlement_time ?? status.transaction_time;
  return value && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(value) ? `${value.replace(' ', 'T')}+07:00` : null;
}

/** Tells the owner which key is wrong without ever logging a key. */
export function keyShape(key: string): string {
  const kind = /^SB-Mid-server-/.test(key) ? 'old sandbox server key' : /^Mid-server-/.test(key) ? 'server key without SB prefix'
    : /client/i.test(key.slice(0, 16)) ? 'client key' : 'unknown format';
  return `${kind}, ${key.length} characters${/[^\x21-\x7e]/.test(key) ? ', contains spaces or hidden characters' : ''}${/^["']|["']$/.test(key) ? ', has quotes' : ''}`;
}

/** Asks both environments for an order that does not exist: 401 means the key is unknown there. */
async function describeKey(config: GatewayConfig): Promise<string> {
  const probe = async (host: string, key: string) => {
    try {
      const response = await fetch(`https://${host}/v2/RD-KEY-CHECK/status`, { cache: 'no-store', signal: AbortSignal.timeout(4000), headers: headers({ ...config, serverKey: key }) });
      const body = (await response.json().catch(() => null)) as { status_code?: string } | null;
      return body?.status_code ?? String(response.status);
    } catch { return 'no answer'; }
  };
  const results = await Promise.all([probe('api.sandbox.midtrans.com', config.serverKey), probe('api.midtrans.com', config.serverKey)]);
  const swapped = config.signatureKeys[0] === config.serverKey;
  return `server key: ${keyShape(config.serverKey)}; sandbox ${results[0]}, production ${results[1]}; signature key: ${swapped ? 'same or missing' : keyShape(config.signatureKeys[0]!)}`;
}

export interface PaymentPageInput { orderId: string; amount: number; description: string; clientName: string; clientEmail: string | null; clientPhone: string | null; finishUrl: string; notificationUrl: string }

export async function createPaymentPage(config: GatewayConfig, input: PaymentPageInput): Promise<string> {
  const response = await fetch(`https://app${suffix(config)}.midtrans.com/snap/v1/transactions`, {
    method: 'POST',
    cache: 'no-store',
    signal: AbortSignal.timeout(12_000),
    headers: { ...headers(config), 'X-Override-Notification': input.notificationUrl },
    body: JSON.stringify({
      transaction_details: { order_id: input.orderId, gross_amount: input.amount },
      item_details: [{ id: input.orderId, name: input.description.slice(0, 50), price: input.amount, quantity: 1 }],
      customer_details: { first_name: input.clientName.slice(0, 50), ...(input.clientEmail ? { email: input.clientEmail } : {}), ...(input.clientPhone ? { phone: input.clientPhone } : {}) },
      credit_card: { secure: true },
      callbacks: { finish: input.finishUrl },
      expiry: { duration: 24, unit: 'hours' },
    }),
  });
  if (!response.ok) {
    console.error('gateway_rejected', response.status, (await response.text()).slice(0, 300), await describeKey(config));
    throw new Error(`midtrans_create_${response.status}`);
  }
  const { redirect_url: url } = (await response.json()) as { redirect_url?: string };
  if (!url || new URL(url).protocol !== 'https:' || !new URL(url).hostname.endsWith('.midtrans.com')) throw new Error('midtrans_create_invalid');
  return url;
}

/** Current state straight from Midtrans; null when no payment method was chosen yet. */
export async function fetchPaymentStatus(config: GatewayConfig, orderId: string): Promise<MidtransStatus | null> {
  const response = await fetch(`https://api${suffix(config)}.midtrans.com/v2/${encodeURIComponent(orderId)}/status`, { cache: 'no-store', signal: AbortSignal.timeout(8000), headers: headers(config) });
  const body = (await response.json().catch(() => null)) as MidtransStatus | null;
  if (response.status === 404 || body?.status_code === '404') return null;
  if (!response.ok || !body?.transaction_status || body.order_id !== orderId) throw new Error(`midtrans_status_${response.status}`);
  return body;
}
