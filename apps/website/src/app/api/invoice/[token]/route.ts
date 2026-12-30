import { getInvoice, isInvoiceToken } from '@/lib/invoice';
import { invoiceFile } from '@/lib/invoice-file';

export const runtime = 'nodejs';

/** The invoice behind its secret link, as a file to keep. The owner gets the same one from the control app. */
export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const headers = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };
  try {
    const invoice = isInvoiceToken(token) ? await getInvoice(token) : null;
    if (!invoice) return new Response('Invoice tidak ditemukan.', { status: 404, headers });
    const file = invoiceFile(invoice, token);
    return new Response(file.bytes, { headers: { ...headers, 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${file.name}"` } });
  } catch (error) { console.error('invoice_file_failed', error instanceof Error ? error.message : 'unknown'); return new Response('Invoicenya belum bisa dibuat. Coba lagi sebentar.', { status: 503, headers }); }
}
