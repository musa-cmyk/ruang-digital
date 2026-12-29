import { getInvoice, isInvoiceToken } from '@/lib/invoice';
import { invoicePdf } from '@/lib/invoice-pdf';

export const runtime = 'nodejs';

/** The invoice behind its secret link, as a file to keep. */
export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const headers = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };
  try {
    const invoice = isInvoiceToken(token) ? await getInvoice(token) : null;
    if (!invoice) return new Response('Invoice tidak ditemukan.', { status: 404, headers });
    return new Response(invoicePdf(invoice), { headers: { ...headers, 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="Invoice ${invoice.invoice_number.replace(/[^\w-]/g, '')}.pdf"` } });
  } catch (error) { console.error('invoice_file_failed', error instanceof Error ? error.message : 'unknown'); return new Response('Invoicenya belum bisa dibuat. Coba lagi sebentar.', { status: 503, headers }); }
}
