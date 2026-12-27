import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getQuotation, isLinkToken, type PublicQuotation } from '@/lib/quotation';
import { whatsappLink } from '@/lib/site';
import { accept } from './actions';

export const metadata: Metadata = { title: 'Penawaran', robots: { index: false, follow: false }, referrer: 'no-referrer' };
export const dynamic = 'force-dynamic';

const rupiah = (amount: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(amount);
const date = (value: string) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(new Date(value));
const PROBLEMS: Record<string, string> = { nama: 'Tulis namamu dulu, minimal dua huruf.', setuju: 'Centang kotak persetujuan dulu.', gagal: 'Persetujuanmu belum tersimpan. Coba lagi sebentar, atau hubungi kami.' };

function Terms({ quotation }: { quotation: PublicQuotation }) {
  const parts = [['Yang dikerjakan', quotation.scope], ['Waktu pengerjaan', quotation.timeline], ['Cara pembayaran', quotation.payment_terms], ['Revisi dan ketentuan lain', quotation.revision_terms]] as const;
  return <>{parts.map(([title, text]) => text && <div key={title} className="quote-term"><h2>{title}</h2><p>{text}</p></div>)}</>;
}

export default async function QuotationPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ masalah?: string }> }) {
  const { token } = await params;
  const { masalah } = await searchParams;
  if (!isLinkToken(token)) notFound();
  const quotation = await getQuotation(token);
  if (!quotation) notFound();
  const open = quotation.state === 'OPEN';
  const problem = masalah ? PROBLEMS[masalah] : undefined;
  const ask = whatsappLink(`Halo Ruang Digital, saya mau membahas penawaran ${quotation.quotation_number}.`);
  return (
    <section className="wrap invoice">
      <div className="invoice-main">
        {quotation.quotation_number.startsWith('UJI-') && <p role="note" className="invoice-alert">Ini penawaran uji coba.</p>}
        <h1>Penawaran {quotation.quotation_number}</h1>
        <p className="lead">Untuk {quotation.client_name}.{quotation.valid_until && ` Berlaku sampai ${date(quotation.valid_until)}.`}</p>
        <ul className="invoice-items">
          {quotation.items.map((item, index) => <li key={index}><span>{item.description}{Number(item.quantity) !== 1 && <small>{Number(item.quantity).toLocaleString('id-ID')} {item.unit} × {rupiah(item.unit_price)}</small>}</span><strong>{rupiah(item.total)}</strong></li>)}
        </ul>
        <dl className="invoice-sum">
          {Number(quotation.discount) > 0 && <div><dt>Diskon</dt><dd>−{rupiah(quotation.discount)}</dd></div>}
          {Number(quotation.tax) > 0 && <div><dt>Pajak</dt><dd>{rupiah(quotation.tax)}</dd></div>}
          <div><dt>Total</dt><dd>{rupiah(quotation.total)}</dd></div>
        </dl>
        <Terms quotation={quotation} />
        {quotation.business && <p className="invoice-from">Dibuat oleh {quotation.business.name}{quotation.business.address && `, ${quotation.business.address}`}</p>}
      </div>
      <aside className={open ? 'invoice-pay' : 'invoice-pay is-done'}>
        {quotation.state === 'ACCEPTED' ? <><h2>Sudah disetujui</h2><p>{quotation.accepted_name && quotation.accepted_at ? `Disetujui oleh ${quotation.accepted_name} pada ${date(quotation.accepted_at)}. ` : ''}Kami akan menghubungimu untuk memulai pekerjaannya.</p></>
          : quotation.state === 'SUPERSEDED' ? <><h2>Ada versi yang lebih baru</h2><p>Penawaran ini sudah diganti. Minta tautan terbarunya lewat WhatsApp.</p></>
          : quotation.state === 'EXPIRED' ? <><h2>Masa berlakunya habis</h2><p>Hubungi kami kalau kamu masih berminat. Kami buatkan yang baru.</p></>
          : quotation.state === 'CLOSED' ? <><h2>Penawaran ditutup</h2><p>Hubungi kami kalau ada yang ingin dibahas.</p></>
          : (
            <form action={accept} className="quote-accept">
              <p>Nilai pekerjaan</p>
              <p className="invoice-amount">{rupiah(quotation.total)}</p>
              {problem && <p role="alert" className="invoice-alert">{problem}</p>}
              <input type="hidden" name="token" value={token} />
              <label>Nama yang menyetujui<input name="name" required minLength={2} maxLength={100} autoComplete="name" /></label>
              <label className="quote-agree"><input type="checkbox" name="agree" required />Saya sudah membaca isinya dan berhak menyetujui penawaran ini.</label>
              <button type="submit" className="button water button-lime pay-button">Setujui penawaran</button>
              <p>Belum ada pembayaran di langkah ini. Mau mengubah isinya? Bahas dulu dengan kami.</p>
            </form>
          )}
        <a href={ask} className="invoice-ask">Bahas lewat WhatsApp</a>
      </aside>
    </section>
  );
}
