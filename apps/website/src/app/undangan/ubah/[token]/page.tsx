import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { currentModel, honored, kindOfModel, planOf, rupiah, type PhotoPlace } from '@ruang-digital/business';
import { InvitationMaker } from '@/components/invitation/InvitationMaker';
import { InvitationShare } from '@/components/invitation/InvitationShare';
import { QrisPay } from '@/components/pay/QrisPay';
import { getOwnInvitation } from '@/lib/invitation';
import { getPrices } from '@/lib/prices';
import { isLinkToken } from '@/lib/quotation';
import { whatsappLink } from '@/lib/site';

export const metadata: Metadata = { title: 'Undanganmu', robots: { index: false, follow: false }, referrer: 'no-referrer' };
export const dynamic = 'force-dynamic';

const date = (value: string) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(new Date(value));

export default async function OwnInvitationPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ foto?: string }> }) {
  const [{ token }, { foto }] = await Promise.all([params, searchParams]);
  if (!isLinkToken(token)) notFound();
  const [own, prices] = await Promise.all([getOwnInvitation(token), getPrices()]);
  if (!own) notFound();
  const couple = honored(own.data);
  const number = `U-${own.number}`;
  const waiting = own.state === 'OPEN' && own.wanted !== own.plan;
  const plan = planOf(own.wanted)!;
  const amount = rupiah(own.price ?? plan.price);
  // An order that waits for its payment keeps its own price in the form too.
  const shown = waiting ? [...prices.filter((row) => row.code !== `UNDANGAN-${plan.id}`), { code: `UNDANGAN-${plan.id}`, price: own.price ?? plan.price, promo_price: null, promo_until: null }] : prices;
  const live = own.state === 'OPEN' && own.plan !== null;
  return (
    <>
      <section className="wrap own-invite">
        <div className="own-head">
          <h1 translate="no">{couple}</h1>
          <p className="lead">{own.state === 'HIDDEN' ? 'Undangan ini sedang kami tutup. Hubungi kami lewat WhatsApp.' : own.state === 'EXPIRED' ? 'Masa tayangnya sudah habis.' : live ? `Sudah tayang sampai ${date(own.expires_at!)}.` : 'Belum tayang. Undangan terbuka setelah pembayaran masuk.'}</p>
          <p className="own-tag"><span translate="no">{number}</span><span>{planOf(own.plan ?? own.wanted)!.name}</span></p>
          {foto === 'ulang' && <p role="alert" className="maker-warn">Tulisannya sudah tersimpan, tetapi ada foto yang belum terkirim. Pilih lagi fotonya di bawah, lalu simpan.</p>}
          {own.state !== 'OPEN' && <div className="actions"><a className="button water button-dark" href={whatsappLink(`Halo Ruang Digital, saya mau bertanya soal undangan ${number}.`)}>Tanya lewat WhatsApp</a></div>}
          {own.state === 'OPEN' && <InvitationShare token={token} title={couple} address={`/undangan/${own.slug}`} couple={couple} kind={kindOfModel(currentModel(own.model))} live={live} personal={own.plan !== null && own.plan !== 'FREE'} />}
        </div>
        {waiting && (
          <aside className="invoice-pay">
            <p className="invoice-label">{`Paket ${plan.name}`}</p>
            <p className="invoice-amount">{amount}</p>
            {own.qris && <QrisPay payload={own.qris.payload} name={own.qris.name} amount={amount} heading="QRIS" />}
            <a className="button water button-lime" href={whatsappLink(`Halo Ruang Digital, saya sudah membayar undangan ${number} paket ${plan.name} (${amount}). Ini buktinya.`)}>Kirim bukti bayar</a>
            <p>Kami periksa pembayarannya, lalu undangannya kami tayangkan.</p>
          </aside>
        )}
      </section>
      {own.state === 'OPEN' && <InvitationMaker prices={shown} editing={{ token, plan: own.plan, wanted: own.wanted, model: own.model, data: own.data, photos: Object.keys(own.photos) as PhotoPlace[] }} />}
    </>
  );
}
