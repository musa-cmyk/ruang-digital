import type { Metadata } from 'next';
import { Page } from '@/components/motion/Page';
import Link from 'next/link';
import { findModel, INVITATION_MODELS, INVITATION_PLANS, INVITATION_STYLES, planOf, rupiah, TEMPLATE_CODES, TEMPLATE_PRICES } from '@ruang-digital/business';
import { Closing } from '@/components/layout/Closing';
import { Hint } from '@/components/layout/Hint';
import { ModelCard } from '@/components/model/ModelCard';
import { Racks, type Rack } from '@/components/store/Racks';
import { Shelf } from '@/components/store/Shelf';
import { getWorks } from '@/lib/portfolio';
import { whatsappLink } from '@/lib/site';
import { getProducts } from '@/lib/store';

export const revalidate = 300;
export const metadata: Metadata = {
  title: 'Etalase',
  description: 'Buku, jurnal, template website, dan undangan digital dari Ruang Digital, ditambah aplikasi yang boleh dipakai gratis.',
  alternates: { canonical: '/etalase' },
};

const BUYING = [
  { title: 'Coba contohnya', text: 'Contoh gratis ada di halaman setiap produk.' },
  { title: 'Bayar di Lynk.id', text: 'Pilih cara bayar yang tersedia di sana.' },
  { title: 'Terima berkasnya', text: 'Dikirim lewat Lynk.id setelah pembayaran masuk.' },
];

/** Half of the shelf, whichever the buyer likes. */
const HALF = Math.floor(TEMPLATE_CODES.length / 2);

export default async function StorePage() {
  const [products, works] = await Promise.all([getProducts(), getWorks()]);
  const free = works.filter((work) => work.is_free && work.live_url);
  const racks: Rack[] = [
    ...(products.length > 0 ? [{ id: 'buku', name: 'Buku dan jurnal', picture: <span className="rack-pic is-books">{products.slice(0, 3).map((product) => product.cover && <img key={product.slug} src={product.cover} alt="" decoding="async" />)}</span>,
      content: <section className="wrap" aria-labelledby="siap-pakai"><Shelf products={products} /><ol className="buy-steps" aria-label="Cara membeli">{BUYING.map((step) => <li key={step.title}><strong>{step.title}</strong><span>{step.text}</span></li>)}</ol></section> }] : []),
    { id: 'template', name: 'Template website', picture: <span className="rack-pic is-web"><img src="/contoh/model-w-9.webp" alt="" decoding="async" /><img src="/contoh/model-w-7.webp" alt="" decoding="async" /></span>,
      content: (
        <section className="wrap" aria-labelledby="rak-template">
          <div className="shelf-head">
            <div className="hinted"><h2 id="rak-template">Template website</h2><Hint>Buka salah satu untuk mencobanya. Setiap template punya kode, sebutkan kodenya waktu membeli beberapa sekaligus. Berkasnya dikirim setelah lunas, lalu kamu ganti sendiri nama, tulisan, dan fotonya.</Hint></div>
            <p className="rack-sums"><span>Satu <strong>{rupiah(TEMPLATE_PRICES.one)}</strong></span><a className="rack-pack" href={whatsappLink(`Halo Ruang Digital, saya mau membeli ${HALF} template website (${rupiah(TEMPLATE_PRICES.half)}). Kode yang saya pilih: `)}><span>{`Pilih ${HALF}`}</span><strong>{rupiah(TEMPLATE_PRICES.half)}</strong></a><a className="rack-pack is-full" href={whatsappLink(`Halo Ruang Digital, saya mau membeli semua template website (${rupiah(TEMPLATE_PRICES.all)}).`)}><span>{`Semua ${TEMPLATE_CODES.length}`}</span><strong>{rupiah(TEMPLATE_PRICES.all)}</strong></a></p>
          </div>
          <ul className="model-list">{TEMPLATE_CODES.map((code) => <li key={code}><ModelCard model={findModel(code)!} heading="h3" /></li>)}</ul>
        </section>
      ) },
    { id: 'undangan', name: 'Undangan digital', picture: <span className="rack-pic is-invite"><img src="/contoh/undangan/mawar.webp" alt="" decoding="async" /><img src="/contoh/undangan/payung.webp" alt="" decoding="async" /><img src="/contoh/undangan/lampion.webp" alt="" decoding="async" /></span>,
      content: (
        <section className="wrap" aria-labelledby="rak-undangan">
          <div className="shelf-head">
            <div className="hinted"><h2 id="rak-undangan">Undangan pernikahan</h2><Hint>Buka salah satu untuk melihat geraknya. Kalau cocok, kamu isi sendiri namanya, lalu tautannya dibagikan lewat WhatsApp.</Hint></div>
            <p className="rack-sums"><Link href="/undangan/buat" className="button water button-dark">Buat undangan</Link></p>
          </div>
          <ul className="invites">{INVITATION_MODELS.map((model) => <li key={model.id}><Link href={`/undangan/contoh/${model.id}`} prefetch={false}><img src={`/contoh/undangan/${model.id}.webp`} alt="" width={540} height={960} loading="lazy" decoding="async" /><strong>{model.name}</strong><span>{model.free ? 'Gratis' : rupiah(planOf('BASIC')!.price)}</span><small>{INVITATION_STYLES[model.style]}</small></Link></li>)}</ul>
          <h3 className="tiers-title">Paket undangan</h3>
          <ul className="tiers">{INVITATION_PLANS.map((plan) => (
            <li key={plan.id} className={plan.open ? 'is-open' : undefined}>
              <p><strong>{plan.name}</strong>{!plan.open && <em>Segera</em>}</p>
              <p className="tier-price">{plan.from && <small>Mulai</small>}{plan.price ? rupiah(plan.price) : 'Rp0'}</p>
              <ul><li>{`Tayang ${plan.life}`}</li>{plan.gets.map((line) => <li key={line}>{line}</li>)}</ul>
            </li>))}</ul>
          <p className="tiers-next">Ulang tahun, aqiqah, dan khitanan menyusul.</p>
        </section>
      ) },
    ...(free.length > 0 ? [{ id: 'gratis', name: 'Aplikasi gratis', picture: <span className="rack-pic is-free">{free.slice(0, 1).map((work) => <img key={work.id} src={work.image} alt="" decoding="async" />)}</span>,
      content: (
        <section className="wrap" aria-labelledby="rak-gratis">
          <div className="shelf-head"><div className="hinted"><h2 id="rak-gratis">Aplikasi gratis</h2><Hint>Buatan kami yang boleh dipakai siapa saja.</Hint></div></div>
          <ul className="free-shelf">{free.map((work) => (
            <li key={work.id}><Link href={`/portfolio/${work.slug}`}><img src={work.image} alt="" loading="lazy" decoding="async" /><strong>{work.title}</strong><span>{work.category === 'android' ? 'Aplikasi Android' : 'Dibuka di browser'}</span></Link></li>
            ))}
            <li className="free-more"><Link href="/portfolio"><strong>Lihat semua karya</strong><span>Termasuk pesanan khusus.</span></Link></li>
          </ul>
        </section>
      ) }] : []),
  ];
  return (
    <Page name="etalase">
      <section className="wrap page-head store-head"><h1>Etalase</h1></section>
      <Racks racks={racks} />
      <Closing title="Belum ada yang pas? Kami buatkan." />
    </Page>
  );
}
