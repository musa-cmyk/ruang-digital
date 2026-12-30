import { invoicePdf, receiptSheet } from '@ruang-digital/business';
import { LOGO_DOOR, LOGO_DOT, LOGO_LEAF, LOGO_WORDS } from '@ruang-digital/ui/components/logo-paths';
import { getClientById } from '@/lib/crm/clients-service';
import { WEBSITE_URL } from '@/lib/finance/format';
import { projectReceipt } from '@/lib/mails/service';
import { getProject } from '@/lib/projects/service';
import { getBusinessSettingsSnapshot } from '@/lib/settings/service';

export const dynamic = 'force-dynamic';
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** The receipt of one project, as the client got it. `?unduh` saves it, otherwise the browser shows it. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, headers = { 'Cache-Control': 'private, no-store' };
  const [project, receipt, settings] = UUID.test(id) ? await Promise.all([getProject(id), projectReceipt(id), getBusinessSettingsSnapshot()]) : [];
  if (!project?.success || !receipt) return new Response('Tanda terima tidak ditemukan.', { status: 404, headers });
  const client = await getClientById(project.data.project.client_id);
  if (!settings?.success || !client.success) return new Response('Data usaha belum bisa dimuat. Coba lagi sebentar.', { status: 503, headers });
  const business = settings.data.businessProfile, { name, phone, email, address } = client.data;
  const file = invoicePdf(receiptSheet({ number: receipt.receipt_number, practice: receipt.is_practice, issued_at: receipt.issued_at, sheet: receipt.sheet, client: { name, phone, email, address } }, {
    business: business ? { name: business.legal_name || business.business_name, phone: business.whatsapp_number || business.phone, email: business.email, address: business.address, tax_id: business.tax_id } : { name: 'Ruang Digital' },
    site: WEBSITE_URL.replace(/^https?:\/\//, ''), signer: 'Musa Abdullah', logo: { door: LOGO_DOOR, leaf: LOGO_LEAF, words: LOGO_WORDS, dot: LOGO_DOT },
  }, WEBSITE_URL));
  const place = new URL(request.url).searchParams.has('unduh') ? 'attachment' : 'inline';
  return new Response(file, { headers: { ...headers, 'Content-Type': 'application/pdf', 'Content-Disposition': `${place}; filename="Tanda Terima ${receipt.receipt_number.replace(/[^\w-]/g, '')}.pdf"` } });
}
