import { callDatabase } from './database';

export interface PublicQuotation {
  quotation_number: string; version_number: number; state: 'OPEN' | 'ACCEPTED' | 'SUPERSEDED' | 'EXPIRED' | 'CLOSED'; valid_until: string | null;
  scope: string | null; timeline: string | null; payment_terms: string | null; revision_terms: string | null;
  subtotal: number; discount: number; tax: number; total: number; accepted_name: string | null; accepted_at: string | null; client_name: string;
  items: Array<{ description: string; quantity: number; unit: string; unit_price: number; total: number }>;
  business: { name: string; address: string | null } | null;
}

export const isLinkToken = (value: unknown): value is string => typeof value === 'string' && /^[0-9a-f]{64}$/.test(value);
export const getQuotation = (token: string) => callDatabase<PublicQuotation | null>('get_public_quotation', { p_token: token });
export const acceptQuotation = (token: string, name: string) => callDatabase<'OK' | 'ACCEPTED' | 'SUPERSEDED' | 'EXPIRED' | 'CLOSED' | 'UNKNOWN'>('accept_public_quotation', { p_token: token, p_name: name });
