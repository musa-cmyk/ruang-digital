import type { AgreedSheet } from '@ruang-digital/business';
import type { EWalletProvider } from '@ruang-digital/types';
import { callDatabase } from './database';
import { fetchPaymentStatus, gatewayOutcome, gatewayTime, type GatewayConfig, type GatewayOutcome } from './midtrans';

export interface PublicInvoice {
  invoice_number: string;
  status: 'ISSUED' | 'VOID';
  issued_at: string;
  due_date: string;
  notes: string | null;
  total: number;
  paid: number;
  /** Lowered by credit notes. */
  credited?: number;
  /** Already taken off `total`. */
  discount?: number;
  client_name: string;
  client_phone?: string | null;
  client_email?: string | null;
  client_address?: string | null;
  payments?: Array<{ paid_at: string; amount: number; way: string }>;
  items: Array<{ description: string; quantity: number; unit: string; unit_price: number; total: number }>;
  business: { name: string; address: string; phone: string; email: string; tax_id?: string | null } | null;
  bank: { bank_name: string; account_number: string; account_holder_name: string } | null;
  wallets: Array<{ provider: EWalletProvider; number: string; holder_name: string }>;
  qris?: { payload: string; name: string } | null;
  /** Only on the last invoice of a project: the whole price and everything paid for it. */
  project_sheet?: AgreedSheet | null;
  pending_orders: string[];
}

export const isInvoiceToken = (value: unknown): value is string => typeof value === 'string' && /^[0-9a-f]{64}$/.test(value);
export const getInvoice = (token: string) => callDatabase<PublicInvoice | null>('get_public_invoice', { p_token: token });

/** Reads the state from Midtrans and records it. Notifications and page visits both end here, in any order. */
export async function syncPayment(config: GatewayConfig, orderId: string): Promise<GatewayOutcome | 'UNKNOWN_ORDER' | null> {
  const status = await fetchPaymentStatus(config, orderId);
  const outcome = status && gatewayOutcome(status);
  if (!status || !outcome) {
    if (status) console.error('gateway_status_needs_owner', orderId, status.transaction_status);
    return null;
  }
  const settle = (value: GatewayOutcome) => callDatabase<GatewayOutcome | 'UNKNOWN_ORDER'>('settle_gateway_payment', {
    p_order_id: orderId, p_environment: config.environment, p_outcome: value, p_amount: Number(status.gross_amount), p_provider_status: status.transaction_status,
    p_transaction_id: status.transaction_id ?? null, p_payment_type: status.payment_type ?? null, p_paid_at: gatewayTime(status),
  });
  const result = await settle(outcome);
  // A card payment cancelled after capture: Midtrans returned the money, so the record must follow.
  return result === 'PAID' && status.transaction_status === 'cancel' ? settle('REFUNDED') : result;
}
