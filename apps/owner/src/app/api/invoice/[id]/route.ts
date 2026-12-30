import { invoicePdf, withAgreed } from '@ruang-digital/business';
import { E_WALLET_NAME, isEWallet } from '@ruang-digital/types';
import { LOGO_DOOR, LOGO_DOT, LOGO_LEAF, LOGO_WORDS } from '@ruang-digital/ui/components/logo-paths';
import { qrPath } from '@ruang-digital/ui/components/qris-code';
import { paymentLink, WEBSITE_URL } from '@/lib/finance/format';
import { getInvoice, purchaseWay } from '@/lib/finance/service';
import { invoiceSheet } from '@/lib/mails/service';
import { getBusinessSettingsSnapshot } from '@/lib/settings/service';
import { listEWallets } from '@/lib/settings/wallets';

export const dynamic = 'force-dynamic';
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Exactly the file the client gets, drafts included. `?unduh` saves it, otherwise the browser shows it. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, headers = { 'Cache-Control': 'private, no-store' };
  if (!UUID.test(id)) return new Response('Invoice tidak ditemukan.', { status: 404, headers });
  const [detail, settings, wallets, way, agreed] = await Promise.all([getInvoice(id), getBusinessSettingsSnapshot(), listEWallets(), purchaseWay(id), invoiceSheet(id)]);
  if (!detail.success) return new Response(detail.error.message, { status: detail.error.code === 'NOT_FOUND' ? 404 : 503, headers });
  if (!settings.success || !wallets.success) return new Response('Data usaha belum bisa dimuat. Coba lagi sebentar.', { status: 503, headers });
  const { invoice, items, payments } = detail.data, business = settings.data.businessProfile, active = wallets.data.filter((wallet) => wallet.is_active), qris = active.find((wallet) => wallet.provider === 'QRIS');
  const file = invoicePdf(withAgreed({
    number: invoice.invoice_number, status: invoice.status, practice: invoice.is_practice, issued_at: invoice.issued_at, due_date: invoice.due_date, notes: invoice.notes,
    items: items.map((item) => ({ ...item, quantity: Number(item.quantity), unit_price: Number(item.unit_price), total: Number(item.total) })), discount: Number(invoice.discount ?? 0), total: Number(invoice.total), paid: Number(invoice.paid), credited: Number(invoice.credited),
    client: { name: invoice.client_name, phone: invoice.client_phone, email: invoice.client_email, address: invoice.client_address },
    business: business ? { name: business.legal_name || business.business_name, phone: business.whatsapp_number || business.phone, email: business.email, address: business.address, tax_id: business.tax_id } : { name: 'Ruang Digital' },
    payments: payments.filter((payment) => payment.status === 'VALID').map((payment) => ({ way: way ?? payment.method, paid_at: payment.paid_at, amount: Number(payment.allocated) })).reverse(),
    bank: settings.data.bankAccounts.find((account) => account.is_default && account.status === 'ACTIVE') ?? null, wallets: active.filter(isEWallet).map((wallet) => ({ ...wallet, name: E_WALLET_NAME[wallet.provider] })),
    qris: qris ? { ...qrPath(qris.number), name: qris.holder_name } : null, link: paymentLink(invoice.public_token), site: WEBSITE_URL.replace(/^https?:\/\//, ''), signer: 'Musa Abdullah',
    logo: { door: LOGO_DOOR, leaf: LOGO_LEAF, words: LOGO_WORDS, dot: LOGO_DOT },
  }, agreed, WEBSITE_URL));
  const place = new URL(request.url).searchParams.has('unduh') ? 'attachment' : 'inline';
  return new Response(file, { headers: { ...headers, 'Content-Type': 'application/pdf', 'Content-Disposition': `${place}; filename="Invoice ${(invoice.invoice_number ?? 'Draft').replace(/[^\w-]/g, '')}.pdf"` } });
}
