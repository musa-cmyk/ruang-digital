import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { OrderForm } from '@/components/request/OrderForm';
import { getOrderForm } from '@/lib/order-form';
import { getPrices } from '@/lib/prices';
import { isLinkToken } from '@/lib/quotation';
import { whatsappLink } from '@/lib/site';

export const metadata: Metadata = { title: 'Formulir lengkap', robots: { index: false, follow: false }, referrer: 'no-referrer' };
export const dynamic = 'force-dynamic';

export default async function OrderFormPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!isLinkToken(token)) notFound();
  const [saved, prices] = await Promise.all([getOrderForm(token), getPrices()]);
  if (!saved) notFound();
  if (saved.state !== 'OPEN') {
    return (
      <section className="wrap page-head">
        <h1>{saved.state === 'LOCKED' ? 'Jawabanmu sedang kami bahas' : 'Permintaan ini sudah ditutup'}</h1>
        <p className="lead">{saved.state === 'LOCKED' ? 'Formulirnya kami kunci supaya rancangannya tidak berubah di tengah jalan. Ada yang mau diubah? Kabari lewat WhatsApp.' : 'Hubungi kami kalau kamu masih membutuhkannya.'}</p>
        <div className="actions"><Link className="button water button-dark" href={`/pesanan/${token}`}>Pantau pesanan</Link><a className="button water button-line" href={whatsappLink('Halo Ruang Digital, saya mau mengubah isi formulir pesanan saya.')}>Kabari lewat WhatsApp</a></div>
      </section>
    );
  }
  return <OrderForm token={token} saved={saved} prices={prices} />;
}
