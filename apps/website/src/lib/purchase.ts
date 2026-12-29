import type { OrderLine, PayWay } from '@ruang-digital/business';
import type { EWalletProvider } from '@ruang-digital/types';
import { callDatabase } from './database';

interface Account { bank_name: string; account_number: string; account_holder_name: string }
interface Wallet { provider: EWalletProvider; number: string; holder_name: string }
export interface Purchase {
  number: number; name: string; title: string; price: number; cut: number; amount: number; status: 'WAITING' | 'CLAIMED' | 'PAID' | 'CANCELLED'; method: PayWay | null; created_at: string; paid_at: string | null;
  /** Only while something has to be paid. */
  qris?: { payload: string; name: string } | null; wallets?: Wallet[]; bank?: Account | null;
  /** Only after it was. */
  key?: string | null; invoice?: string | null; invoice_number?: string | null;
}
export const getPurchase = (token: string) => callDatabase<Purchase | null>('get_purchase', { p_token: token });
type Started = { status: 'RATE_LIMITED' } | { status: 'OK'; token: string; number: number; is_new: boolean };
export async function startPurchase(input: { submission: string; name: string; phone: string; title: string; codes: string[]; all: boolean; price: number; items: OrderLine[]; ip: string }): Promise<Started> {
  const order = { p_submission: input.submission, p_name: input.name, p_phone: input.phone, p_title: input.title, p_codes: input.codes, p_all: input.all, p_price: input.price, p_ip_hash: input.ip };
  try { return await callDatabase<Started>('start_purchase', { ...order, p_items: input.items }); } catch (error) {
    // A database that does not keep the lines yet still sells; the invoice then has one line.
    if (!(error instanceof Error) || !error.message.endsWith('_404')) throw error;
    return callDatabase<Started>('start_purchase', order);
  }
}
export const claimPurchase = (token: string, way: PayWay) => callDatabase<{ status: 'UNKNOWN' | 'SAME' | 'PAID' | 'CANCELLED' } | { status: 'NEW'; number: number; amount: number }>('claim_purchase', { p_token: token, p_method: way });
