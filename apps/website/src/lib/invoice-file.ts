import { invoicePdf, withAgreed, type InvoiceSheet } from '@ruang-digital/business';
import { E_WALLET_NAME } from '@ruang-digital/types';
import { LOGO_DOOR, LOGO_DOT, LOGO_LEAF, LOGO_WORDS } from '@ruang-digital/ui/components/logo-paths';
import { qrPath } from '@ruang-digital/ui/components/qris-code';
import type { PublicInvoice } from './invoice';
import { SITE } from './site';

export const SITE_NAME = SITE.url.replace(/^https?:\/\//, '');
/** The same head and signature on every paper. */
export const paper = (business: InvoiceSheet['business'] | null): Pick<InvoiceSheet, 'business' | 'site' | 'signer' | 'logo'> => ({ business: business ?? { name: SITE.name }, site: SITE_NAME, signer: SITE.owner, logo: { door: LOGO_DOOR, leaf: LOGO_LEAF, words: LOGO_WORDS, dot: LOGO_DOT } });

export const invoiceFile = (invoice: PublicInvoice, token: string) => ({
  name: `Invoice ${invoice.invoice_number.replace(/[^\w-]/g, '')}.pdf`,
  bytes: invoicePdf(withAgreed({
    ...paper(invoice.business), number: invoice.invoice_number, status: invoice.status, practice: invoice.invoice_number.startsWith('UJI-'), issued_at: invoice.issued_at, due_date: invoice.due_date, notes: invoice.notes,
    items: invoice.items, discount: Number(invoice.discount ?? 0), total: Number(invoice.total), paid: Number(invoice.paid), credited: Number(invoice.credited ?? 0),
    client: { name: invoice.client_name, phone: invoice.client_phone, email: invoice.client_email, address: invoice.client_address }, payments: invoice.payments ?? [],
    bank: invoice.bank, wallets: invoice.wallets.map((wallet) => ({ ...wallet, name: E_WALLET_NAME[wallet.provider] })), qris: invoice.qris ? { ...qrPath(invoice.qris.payload), name: invoice.qris.name } : null,
    link: `${SITE.url}/bayar/${token}`,
  }, invoice.project_sheet, SITE.url)),
});
