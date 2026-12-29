import type { Metadata } from 'next';
import { Page } from '@/components/motion/Page';
import Link from 'next/link';
import { findModel, INVITATION_KINDS, INVITATION_STYLES, modelsOf, planOf, rupiah, TEMPLATE_CODES, TEMPLATE_PRICES, type MadeKind } from '@ruang-digital/business';
import { Closing } from '@/components/layout/Closing';
import { Hint } from '@/components/layout/Hint';
import { ModelCard } from '@/components/model/ModelCard';
import { Racks, type Rack } from '@/components/store/Racks';
import { KindAsk, Kinds } from '@/components/invitation/Kinds';
import { Packs } from '@/components/invitation/Packs';
import { Shelf } from '@/components/store/Shelf';
import { getWorks } from '@/lib/portfolio';
import { small } from '@/lib/small';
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

const SHOWN = ['capy-journal', 'bedugin', 'jaitke', 'lakubun'];

/** Half of the shelf, whichever the buyer likes. */
const HALF = Math.floor(TEMPLATE_CODES.length / 2);

/** The designs of one occasion. A short shelf ends with a card that asks for examples. */
function InviteShelf({ kind }: { kind: MadeKind }) {
  const models = modelsOf(kind), title = INVITATION_KINDS.find((item) => item.id === kind)!.title;
  return (
    <>
      <div className="shelf-head">
        <div className="hinted"><h2 id={`rak-${kind}`}>{title}</h2><Hint>Buka salah satu untuk melihat geraknya. Kalau cocok, kamu isi sendiri namanya, lalu tautannya dibagikan lewat WhatsApp.</Hint></div>
        <p className="rack-sums"><Link href={kind === 'nikah' ? '/undangan/buat' : `/undangan/buat?acara=${kind}`} className="button water button-dark">Buat undangan</Link></p>
      </div>
      <ul className="invites">{models.map((model) => <li key={model.id}><Link href={`/undangan/contoh/${model.id}`} prefetch={false}><img src={`/kecil/contoh/undangan/${model.id}.webp`} alt="" width={440} height={782} loading="lazy" decoding="async" /><strong>{model.name}</strong><span>{model.free ? 'Gratis' : rupiah(planOf('BASIC')!.price)}</span><small>{INVITATION_STYLES[model.style]}</small></Link></li>)}{models.length % 4 > 1 && <KindAsk title={title} />}</ul>
    </>
  );
}

export default async function StorePage() {
  const [products, works] = await Promise.all([getProducts(), getWorks()]);
  const free = works.filter((work) => work.is_free && work.live_url);
  // Four works that look different from each other, so the picture shows there is more than one.
  const shown = [...SHOWN.flatMap((slug) => free.find((work) => work.slug === slug) ?? []), ...free.filter((work) => !SHOWN.includes(work.slug))].slice(0, 4);
  const racks: Rack[] = [
    ...(products.length > 0 ? [{ id: 'buku', name: 'Buku dan jurnal', picture: <span className="rack-pic is-books">{products.slice(0, 3).map((product) => product.cover && <img key={product.slug} src={small(product.cover)} alt="" loading="lazy" decoding="async" />)}</span>,
      content: <section className="wrap" aria-labelledby="siap-pakai"><Shelf products={products} /><ol className="buy-steps" aria-label="Cara membeli">{BUYING.map((step) => <li key={step.title}><strong>{step.title}</strong><span>{step.text}</span></li>)}</ol></section> }] : []),
    { id: 'template', name: 'Template website', picture: <span className="rack-pic is-web"><img src="/kecil/contoh/model-w-9.webp" alt="" loading="lazy" decoding="async" /><img src="/kecil/contoh/model-w-7.webp" alt="" loading="lazy" decoding="async" /></span>,
      content: (
        <section className="wrap" aria-labelledby="rak-template">
          <div className="shelf-head">
            <div className="hinted"><h2 id="rak-template">Template website</h2><Hint>Buka salah satu untuk mencobanya. Setiap template punya kode, sebutkan kodenya waktu membeli beberapa sekaligus. Berkasnya dikirim setelah lunas, lalu kamu ganti sendiri nama, tulisan, dan fotonya.</Hint></div>
            <p className="rack-sums"><span>Satu <strong>{rupiah(TEMPLATE_PRICES.one)}</strong></span><a className="rack-pack" href={whatsappLink(`Halo Ruang Digital, saya mau membeli ${HALF} template website (${rupiah(TEMPLATE_PRICES.half)}). Kode yang saya pilih: `)}><span>{`Pilih ${HALF}`}</span><strong>{rupiah(TEMPLATE_PRICES.half)}</strong></a><a className="rack-pack is-full" href={whatsappLink(`Halo Ruang Digital, saya mau membeli semua template website (${rupiah(TEMPLATE_PRICES.all)}).`)}><span>{`Semua ${TEMPLATE_CODES.length}`}</span><strong>{rupiah(TEMPLATE_PRICES.all)}</strong></a></p>
          </div>
          <ul className="model-list">{TEMPLATE_CODES.map((code) => <li key={code}><ModelCard model={findModel(code)!} heading="h3" /></li>)}</ul>
        </section>
      ) },
    { id: 'undangan', name: 'Undangan digital', picture: <span className="rack-pic is-invite"><img src="/kecil/contoh/undangan/mawar.webp" alt="" loading="lazy" decoding="async" /><img src="/kecil/contoh/undangan/payung.webp" alt="" loading="lazy" decoding="async" /><img src="/kecil/contoh/undangan/lampion.webp" alt="" loading="lazy" decoding="async" /></span>,
      content: (
        <section className="wrap" aria-label="Undangan digital">
          <Kinds shelves={{ nikah: <InviteShelf kind="nikah" />, 'ulang-tahun': <InviteShelf kind="ulang-tahun" />, aqiqah: <InviteShelf kind="aqiqah" />, khitanan: <InviteShelf kind="khitanan" />, wisuda: <InviteShelf kind="wisuda" />, syukuran: <InviteShelf kind="syukuran" />, pengajian: <InviteShelf kind="pengajian" /> }} />
          <Packs />
        </section>
      ) },
    ...(free.length > 0 ? [{ id: 'gratis', name: 'Aplikasi gratis', picture: <span className="rack-pic is-free">{shown.map((work) => <img key={work.id} src={small(work.image)} alt="" loading="lazy" decoding="async" />)}</span>,
      content: (
        <section className="wrap" aria-labelledby="rak-gratis">
          <div className="shelf-head"><div className="hinted"><h2 id="rak-gratis">Aplikasi gratis</h2><Hint>Buatan kami yang boleh dipakai siapa saja.</Hint></div></div>
          <ul className="free-shelf">{free.map((work) => (
            <li key={work.id}><Link href={`/portfolio/${work.slug}`}><img src={small(work.image)} alt="" loading="lazy" decoding="async" /><strong>{work.title}</strong><span>{work.category === 'android' ? 'Aplikasi Android' : 'Dibuka di browser'}</span></Link></li>
            ))}
            <li className="free-more"><Link href="/portfolio"><strong>Lihat semua karya</strong><span>Termasuk pesanan khusus.</span></Link></li>
          </ul>
        </section>
      ) }] : []),
  ];
  return (
    <Page name="etalase">
      <section className="wrap page-head store-head"><h1>Etalase</h1><Link href="/boxqu" className="box-door"><svg viewBox="0 0 44 40" aria-hidden="true"><path fill="#B98750" d="M22 16 40 10v20L22 38z" /><path fill="#D3A26A" d="M22 16 4 10v20l18 8z" /><path fill="#8A6033" d="M4 10 22 4l18 6-18 6z" /><path fill="#E0B27B" d="M4 10 22 16l-5 6L0 15.500zM40 10 22 16l5 6 17-6.500z" /><path fill="#A3FF3F" d="m16 3 8-2 4 8-8 3z" /></svg>Buka BoxQu</Link></section>
      <Racks racks={racks} />
      <Closing title="Belum ada yang pas? Kami buatkan." />
    </Page>
  );
}
