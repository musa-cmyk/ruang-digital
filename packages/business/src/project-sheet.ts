/**
 * @file packages/business/src/project-sheet.ts
 * @description The two papers of a project, made from what the database wrote down: the receipt at the start and the invoice at the end.
 */

import type { InvoiceSheet } from './invoice-pdf';

/** What was agreed in the quotation, and every payment for it. */
export interface AgreedSheet {
  total: number; discount: number; tax: number; paid: number; revision_terms?: string | null;
  items: InvoiceSheet['items']; payments: InvoiceSheet['payments'];
  project: { id: string; number: string; name: string; start: string | null; deadline: string | null; token: string } | null;
}
export interface ReceiptRead { number: string; practice: boolean; issued_at: string; sheet: AgreedSheet; client: InvoiceSheet['client'] }
type Common = Pick<InvoiceSheet, 'business' | 'site' | 'signer' | 'logo'>;

const facts = (agreed: AgreedSheet, siteUrl: string): Pick<InvoiceSheet, 'items' | 'discount' | 'tax' | 'total' | 'paid' | 'payments' | 'project'> => ({
  items: agreed.items.map((item) => ({ ...item, quantity: Number(item.quantity), unit_price: Number(item.unit_price), total: Number(item.total) })), discount: Number(agreed.discount), tax: Number(agreed.tax), total: Number(agreed.total), paid: Number(agreed.paid), payments: agreed.payments,
  project: agreed.project && {
    number: agreed.project.number, name: agreed.project.name, start: agreed.project.start, deadline: agreed.project.deadline, link: `${siteUrl}/pesanan/${agreed.project.token}`,
    promises: [agreed.revision_terms?.split('\n')[0]?.trim() || 'Dua kali revisi gratis.', 'Garansi perbaikan 30 hari setelah serah terima.', 'Setelah lunas, website dan kodenya milikmu, kecuali template dasarnya yang dijual untuk umum.'],
  },
});
/** The last invoice of a project shows the whole price with the down payment taken off. Any other invoice stays as it is. */
export const withAgreed = (sheet: InvoiceSheet, agreed: AgreedSheet | null | undefined, siteUrl: string): InvoiceSheet => (agreed ? { ...sheet, ...facts(agreed, siteUrl) } : sheet);
export const receiptSheet = (receipt: ReceiptRead, common: Common, siteUrl: string): InvoiceSheet => ({
  ...common, ...facts(receipt.sheet, siteUrl), kind: 'RECEIPT', number: receipt.number, status: 'ISSUED', practice: receipt.practice, issued_at: receipt.issued_at, due_date: null, notes: null, credited: 0, client: receipt.client,
  bank: null, wallets: [], qris: null, link: null,
});
