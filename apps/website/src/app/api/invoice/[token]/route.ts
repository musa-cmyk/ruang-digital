import { invoicePdf } from '@ruang-digital/business';
import { E_WALLET_NAME } from '@ruang-digital/types';
import { LOGO_DOOR, LOGO_DOT, LOGO_LEAF, LOGO_WORDS } from '@ruang-digital/ui/components/logo-paths';
import { qrPath } from '@ruang-digital/ui/components/qris-code';
import { getInvoice, isInvoiceToken } from '@/lib/invoice';
import { SITE } from '@/lib/site';

export const runtime = 'nodejs';

/** The invoice behind its secret link, as a file to keep. The owner gets the same one from the control app. */
export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const headers = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };
  try {
    const invoice = isInvoiceToken(token) ? await getInvoice(token) : null;
    if (!invoice) return new Response('Invoice tidak ditemukan.', { status: 404, headers });
    const file = invoicePdf({
      number: invoice.invoice_number, status: invoice.status, practice: invoice.invoice_number.startsWith('UJI-'), issued_at: invoice.issued_at, due_date: invoice.due_date, notes: invoice.notes,
      items: invoice.items, discount: Number(invoice.discount ?? 0), total: Number(invoice.total), paid: Number(invoice.paid), credited: Number(invoice.credited ?? 0),
      client: { name: invoice.client_name, phone: invoice.client_phone, email: invoice.client_email, address: invoice.client_address }, business: invoice.business ?? { name: SITE.name }, payments: invoice.payments ?? [],
      bank: invoice.bank, wallets: invoice.wallets.map((wallet) => ({ ...wallet, name: E_WALLET_NAME[wallet.provider] })), qris: invoice.qris ? { ...qrPath(invoice.qris.payload), name: invoice.qris.name } : null,
      link: `${SITE.url}/bayar/${token}`, site: SITE.url.replace(/^https?:\/\//, ''), signer: SITE.owner, logo: { door: LOGO_DOOR, leaf: LOGO_LEAF, words: LOGO_WORDS, dot: LOGO_DOT },
    });
    return new Response(file, { headers: { ...headers, 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="Invoice ${invoice.invoice_number.replace(/[^\w-]/g, '')}.pdf"` } });
  } catch (error) { console.error('invoice_file_failed', error instanceof Error ? error.message : 'unknown'); return new Response('Invoicenya belum bisa dibuat. Coba lagi sebentar.', { status: 503, headers }); }
}
