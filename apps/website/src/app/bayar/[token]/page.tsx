import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AutoRefresh } from '@/components/pay/AutoRefresh';
import { PayButton } from '@/components/pay/PayButton';
import { getInvoice, isInvoiceToken, syncPayment } from '@/lib/invoice';
import { gatewayConfig } from '@/lib/midtrans';
import { whatsappLink } from '@/lib/site';

export const metadata: Metadata = { title: 'Invoice', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const rupiah = (amount: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(amount);
const date = (value: string) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(new Date(value));

export default async function InvoicePage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ selesai?: string; gagal?: string }> }) {
  const { token } = await params;
  const { selesai, gagal } = await searchParams;
  if (!isInvoiceToken(token)) notFound();
  const config = gatewayConfig();
  let invoice = await getInvoice(token);
  if (!invoice) notFound();
  // Covers a notification that is late or never arrives.
  if (config && invoice.status === 'ISSUED' && invoice.paid < invoice.total && invoice.pending_orders.length) {
    const results = await Promise.allSettled(invoice.pending_orders.map((order) => syncPayment(config, order)));
    if (results.some((result) => result.status === 'fulfilled' && result.value === 'PAID')) invoice = (await getInvoice(token)) ?? invoice;
  }
  const balance = invoice.total - invoice.paid;
  const payable = invoice.status === 'ISSUED' && balance > 0;
  const checking = payable && !!selesai && invoice.pending_orders.length > 0;
  const ask = whatsappLink(`Halo Ruang Digital, saya mau tanya soal invoice ${invoice.invoice_number}.`);
  return (
    <section className="wrap invoice">
      <div className="invoice-main">
        {invoice.invoice_number.startsWith('UJI-') && <p role="note" className="invoice-alert">Ini invoice uji coba. Bukan tagihan dan tidak perlu dibayar.</p>}
        <h1>Invoice {invoice.invoice_number}</h1>
        <p className="lead">Untuk {invoice.client_name}. Jatuh tempo {date(invoice.due_date)}.</p>
        <ul className="invoice-items">
          {invoice.items.map((item, index) => (
            <li key={index}><span>{item.description}{(item.quantity !== 1 || invoice!.items.length > 1) && <small>{Number(item.quantity).toLocaleString('id-ID')} {item.unit} × {rupiah(item.unit_price)}</small>}</span><strong>{rupiah(item.total)}</strong></li>
          ))}
        </ul>
        <dl className="invoice-sum">
          <div><dt>Total</dt><dd>{rupiah(invoice.total)}</dd></div>
          {invoice.paid > 0 && <div><dt>Sudah dibayar</dt><dd>{rupiah(invoice.paid)}</dd></div>}
        </dl>
        {invoice.notes && <p className="invoice-notes">{invoice.notes}</p>}
        {invoice.business && <p className="invoice-from">Ditagihkan oleh {invoice.business.name}, {invoice.business.address}</p>}
      </div>
      <aside className={payable ? 'invoice-pay' : 'invoice-pay is-done'} aria-live="polite">
        {invoice.status === 'VOID' ? <><h2>Invoice dibatalkan</h2><p>Tagihan ini tidak perlu dibayar.</p></>
          : !payable ? <><h2>Lunas</h2><p>Terima kasih. Pembayaran {rupiah(invoice.paid)} sudah kami terima.</p></>
          : (
            <>
              <p className="invoice-label">{invoice.paid > 0 ? 'Sisa yang perlu dibayar' : 'Yang perlu dibayar'}</p>
              <p className="invoice-amount">{rupiah(balance)}</p>
              {checking && <><AutoRefresh /><p role="status" className="invoice-alert">Pembayaranmu sedang diperiksa. Halaman ini berubah sendiri begitu masuk. Kalau kamu belum membayar, tekan tombol di bawah untuk melanjutkan.</p></>}
              {gagal && <p role="alert" className="invoice-alert">Halaman bayar belum bisa dibuka. Coba lagi sebentar{invoice.bank ? ', atau transfer ke rekening di bawah' : ', atau hubungi kami'}.</p>}
              {config?.environment === 'SANDBOX' && <p className="invoice-alert">Mode uji coba. Jangan membayar dengan uang sungguhan.</p>}
              {config && <><PayButton token={token} amount={rupiah(balance)} /><p>Pilih QRIS, virtual account, atau e-wallet di halaman Midtrans. Status invoice berubah sendiri setelah pembayaran masuk.</p></>}
              {invoice.bank && (
                <div className="invoice-bank">
                  <h2>{config ? 'Atau transfer bank' : 'Transfer bank'}</h2>
                  <p>{invoice.bank.bank_name}<strong>{invoice.bank.account_number}</strong>a.n. {invoice.bank.account_holder_name}</p>
                  <p>Kirim bukti transfernya lewat WhatsApp supaya kami catat.</p>
                </div>
              )}
              {!config && !invoice.bank && <p>Hubungi kami untuk cara pembayarannya.</p>}
            </>
          )}
        <a href={ask} className="invoice-ask">Tanya lewat WhatsApp</a>
      </aside>
    </section>
  );
}
