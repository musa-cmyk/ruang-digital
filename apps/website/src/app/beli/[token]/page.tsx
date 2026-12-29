import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PayHere } from '@/components/buy/PayHere';
import { RememberOrder } from '@/components/order/saved';
import { Sign } from '@/components/layout/Sign';
import { AutoRefresh } from '@/components/pay/AutoRefresh';
import { CopyNumber } from '@/components/pay/CopyNumber';
import { rupiah } from '@ruang-digital/business';
import { isInvoiceToken } from '@/lib/invoice';
import { getPurchase } from '@/lib/purchase';
import { whatsappLink } from '@/lib/site';
import '@/components/buy/buy.css';

export const metadata: Metadata = { title: 'Pembelian', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

const date = (value: string) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(new Date(value));

export default async function PurchasePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const purchase = isInvoiceToken(token) ? await getPurchase(token) : null;
  if (!purchase) notFound();
  const { status } = purchase, paid = status === 'PAID';
  const ask = whatsappLink(`Halo Ruang Digital, saya mau tanya soal pembelian nomor ${purchase.number}.`);
  return (
    <section className="wrap invoice buy-pay">
      {status !== 'CANCELLED' && <RememberOrder token={token} title={`Pembelian nomor ${purchase.number}`} buy />}
      <div className="invoice-main">
        <h1>{paid ? 'Terima kasih' : status === 'CANCELLED' ? 'Dibatalkan' : 'Bayar pesananmu'}</h1>
        <p className="lead">{`Pembelian nomor ${purchase.number}, ${date(purchase.created_at)}`}</p>
        <ul className="invoice-items"><li><span>{purchase.title}</span><strong>{rupiah(purchase.price)}</strong></li></ul>
        <dl className="invoice-sum">
          <div className="buy-cut"><dt>Potongan kode unik</dt><dd>{`-${rupiah(purchase.cut)}`}</dd></div>
          <div><dt>{paid ? 'Sudah dibayar' : 'Total'}</dt><dd>{rupiah(purchase.amount)}</dd></div>
        </dl>
        {!paid && status !== 'CANCELLED' && <ol className="buy-route" aria-label="Urutannya">{[['wallet', 'Bayar'], ['look', 'Kami cocokkan'], ['download', 'Unduh berkasnya']].map(([icon, step], index) => <li key={step} aria-current={(status === 'CLAIMED' ? 1 : 0) === index ? 'step' : undefined}><Sign name={icon as 'wallet'} />{step}</li>)}</ol>}
      </div>
      <aside className={paid || status === 'CANCELLED' ? 'invoice-pay is-done' : 'invoice-pay'} aria-live="polite">
        {paid ? (
          <>
            <h2>Lunas</h2>
            {purchase.key ? <><Link href={`/boxqu#${purchase.key}`} className="button water button-dark" prefetch={false}><Sign name="download" />Unduh berkasnya</Link>
              <div className="invoice-account buy-key"><p>Kuncimu<strong translate="no">{purchase.key}</strong></p><CopyNumber value={purchase.key} label="Salin kunci" /></div></> : <p>Kuncinya sedang ditutup. Hubungi kami lewat WhatsApp.</p>}
            {purchase.invoice && <a href={`/api/invoice/${purchase.invoice}`} className="button water button-line" download><Sign name="receipt" />Unduh invoice</a>}
          </>
        ) : status === 'CANCELLED' ? <><h2>Tidak perlu dibayar</h2><Link href="/beli" className="button water button-dark">Pesan lagi</Link></> : (
          <><AutoRefresh every={10} times={360} /><PayHere token={token} amount={purchase.amount} claimed={status === 'CLAIMED'} method={purchase.method} qris={purchase.qris ?? null} wallets={purchase.wallets ?? []} bank={purchase.bank ?? null} /></>
        )}
        <a href={ask} className="invoice-ask">Tanya lewat WhatsApp</a>
      </aside>
    </section>
  );
}
