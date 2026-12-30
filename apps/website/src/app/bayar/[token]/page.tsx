import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AutoRefresh } from '@/components/pay/AutoRefresh';
import { CopyNumber } from '@/components/pay/CopyNumber';
import { QrisPay } from '@/components/pay/QrisPay';
import { PayButton } from '@/components/pay/PayButton';
import { E_WALLET_NAME } from '@ruang-digital/types';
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
  if (config && invoice.status === 'ISSUED' && invoice.paid + (invoice.credited ?? 0) < invoice.total && invoice.pending_orders.length) {
    const results = await Promise.allSettled(invoice.pending_orders.map((order) => syncPayment(config, order)));
    if (results.some((result) => result.status === 'fulfilled' && result.value === 'PAID')) invoice = (await getInvoice(token)) ?? invoice;
  }
  const credited = invoice.credited ?? 0;
  const balance = invoice.total - invoice.paid - credited;
  // The last invoice of a project shows the whole price with the down payment taken off. What is left stays the same.
  const agreed = invoice.project_sheet, view = agreed ?? { items: invoice.items, discount: invoice.discount ?? 0, total: invoice.total, paid: invoice.paid };
  const wallets = invoice.wallets ?? [];
  const payable = invoice.status === 'ISSUED' && balance > 0;
  const checking = payable && !!selesai && invoice.pending_orders.length > 0;
  const ask = whatsappLink(`Halo Ruang Digital, saya mau tanya soal invoice ${invoice.invoice_number}.`);
  return (
    <section className="wrap invoice">
      <div className="invoice-main">
        {invoice.invoice_number.startsWith('UJI-') && <p role="note" className="invoice-alert">Ini invoice uji coba. Bukan tagihan dan tidak perlu dibayar.</p>}
        <h1>Invoice {invoice.invoice_number}</h1>
        <p className="lead">{agreed?.project && <>{`${agreed.project.name}, ${agreed.project.number}`}<br /></>}Untuk {invoice.client_name}. Jatuh tempo {date(invoice.due_date)}.</p>
        <ul className="invoice-items">
          {view.items.map((item, index) => (
            <li key={index}><span>{item.description.split('\n')[0]}{item.description.includes('\n') && <small>{item.description.split('\n').slice(1).join(' ')}</small>}{(item.quantity !== 1 || view.items.length > 1) && <small>{Number(item.quantity).toLocaleString('id-ID')} {item.unit} × {rupiah(item.unit_price)}</small>}</span><strong>{rupiah(item.total)}</strong></li>
          ))}
        </ul>
        <dl className="invoice-sum">
          {Number(view.discount) > 0 && <div><dt>{agreed ? 'Potongan' : 'Potongan kode unik'}</dt><dd>{`-${rupiah(Number(view.discount))}`}</dd></div>}
          <div><dt>Total</dt><dd>{rupiah(view.total)}</dd></div>
          {credited > 0 && <div><dt>Dikurangi nota kredit</dt><dd>{rupiah(credited)}</dd></div>}
          {view.paid > 0 && <div><dt>{agreed && balance > 0 ? 'Uang muka' : 'Sudah dibayar'}</dt><dd>{rupiah(view.paid)}</dd></div>}
        </dl>
        {invoice.notes && <p className="invoice-notes">{invoice.notes}</p>}
        {invoice.business && <p className="invoice-from">Ditagihkan oleh {invoice.business.name}, {invoice.business.address}</p>}
      </div>
      <aside className={payable ? 'invoice-pay' : 'invoice-pay is-done'} aria-live="polite">
        {invoice.status === 'VOID' ? <><h2>Invoice dibatalkan</h2><p>Tagihan ini tidak perlu dibayar.</p></>
          : !payable ? <><h2>Lunas</h2>{view.paid > 0 ? <p>Terima kasih. Pembayaran {rupiah(view.paid)} sudah kami terima.</p> : <p>Tidak ada lagi yang perlu dibayar.</p>}</>
          : (
            <>
              <p className="invoice-label">{view.paid + credited > 0 ? 'Sisa yang perlu dibayar' : 'Yang perlu dibayar'}</p>
              <p className="invoice-amount">{rupiah(balance)}</p>
              {checking && <><AutoRefresh /><p role="status" className="invoice-alert">Pembayaranmu sedang diperiksa. Halaman ini berubah sendiri begitu masuk. Kalau kamu belum membayar, tekan tombol di bawah untuk melanjutkan.</p></>}
              {gagal && <p role="alert" className="invoice-alert">Halaman bayar belum bisa dibuka. Coba lagi sebentar{invoice.bank ? ', atau transfer ke rekening di bawah' : ', atau hubungi kami'}.</p>}
              {config?.environment === 'SANDBOX' && <p className="invoice-alert">Mode uji coba. Jangan membayar dengan uang sungguhan.</p>}
              {config && <><PayButton token={token} amount={rupiah(balance)} /><p>Pilih QRIS, virtual account, atau e-wallet di halaman Midtrans. Status invoice berubah sendiri setelah pembayaran masuk.</p></>}
              {invoice.qris && <QrisPay payload={invoice.qris.payload} name={invoice.qris.name} amount={rupiah(balance)} heading={config ? 'Atau QRIS' : 'QRIS'} />}
              {invoice.bank && (
                <div className="invoice-bank">
                  <h2>{config || invoice.qris ? 'Atau transfer bank' : 'Transfer bank'}</h2>
                  <div className="invoice-account">
                    <p translate="no">{invoice.bank.bank_name}<strong>{invoice.bank.account_number}</strong>a.n. {invoice.bank.account_holder_name}</p>
                    <CopyNumber value={invoice.bank.account_number} label="Salin nomor rekening" />
                  </div>
                </div>
              )}
              {wallets.length > 0 && (
                <div className="invoice-bank">
                  <h2>{config || invoice.bank || invoice.qris ? 'Atau e-wallet' : 'E-wallet'}</h2>
                  <ul className="invoice-wallets">
                    {wallets.map((wallet) => (
                      <li key={wallet.provider} className="invoice-account">
                        <p translate="no">{E_WALLET_NAME[wallet.provider]}<strong>{wallet.number}</strong>a.n. {wallet.holder_name}</p>
                        <CopyNumber value={wallet.number} label={`Salin nomor ${E_WALLET_NAME[wallet.provider]}`} />
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {(invoice.bank || invoice.qris || wallets.length > 0) && <p>Kirim bukti pembayarannya lewat WhatsApp supaya kami catat.</p>}
              {!config && !invoice.bank && !invoice.qris && !wallets.length && <p>Hubungi kami untuk cara pembayarannya.</p>}
            </>
          )}
        <a href={`/api/invoice/${token}`} className="invoice-ask" download>Unduh invoice</a>
        <a href={ask} className="invoice-ask">Tanya lewat WhatsApp</a>
      </aside>
    </section>
  );
}
