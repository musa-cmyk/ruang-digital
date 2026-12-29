import type { Metadata } from 'next';
import { Page } from '@/components/motion/Page';
import Link from 'next/link';
import { cheapestTemplate, findModel, INVITATION_KINDS, modelsOf, priceBook, rupiah, TEMPLATE_CODES, type MadeKind, type Price } from '@ruang-digital/business';
import { Closing } from '@/components/layout/Closing';
import { Few } from '@/components/layout/Few';
import { Hint } from '@/components/layout/Hint';
import { Sign } from '@/components/layout/Sign';
import { ModelCard } from '@/components/model/ModelCard';
import { PromoNote, Was } from '@/components/price/Was';
import { Racks, type Rack } from '@/components/store/Racks';
import { KindAsk, Kinds } from '@/components/invitation/Kinds';
import { Packs } from '@/components/invitation/Packs';
import { Support } from '@/components/store/Support';
import { Shelf } from '@/components/store/Shelf';
import { getPrices } from '@/lib/prices';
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
  { icon: 'look', title: 'Coba contohnya' },
  { icon: 'card', title: 'Bayar di Lynk.id' },
  { icon: 'download', title: 'Terima berkasnya' },
] as const;

const SHOWN = ['capy-journal', 'bedugin', 'jaitke', 'lakubun'];

/** Half of the shelf, whichever the buyer likes. */
const HALF = Math.floor(TEMPLATE_CODES.length / 2);

/** The designs of one occasion. A short shelf ends with a card that asks for examples. */
function InviteShelf({ kind, basic }: { kind: MadeKind; basic: Price }) {
  const models = modelsOf(kind), title = INVITATION_KINDS.find((item) => item.id === kind)!.title;
  return (
    <>
      <div className="shelf-head">
        <div className="hinted"><h2 id={`rak-${kind}`}>{title}</h2><Hint>Buka salah satu untuk melihat geraknya. Kalau cocok, kamu isi sendiri namanya, lalu tautannya dibagikan lewat WhatsApp.</Hint></div>
        <p className="rack-sums"><Link href={kind === 'nikah' ? '/undangan/buat' : `/undangan/buat?acara=${kind}`} className="button water button-dark">Buat undangan</Link></p>
      </div>
      <ul className="invites">{models.map((model) => <li key={model.id}><Link href={`/undangan/contoh/${model.id}`} prefetch={false}><img src={`/kecil/contoh/undangan/${model.id}.webp`} alt="" width={440} height={782} loading="lazy" decoding="async" /><strong>{model.name}</strong><span>{model.free ? 'Gratis' : <><Was price={basic} />{rupiah(basic.price)}</>}</span></Link></li>)}{models.length % 4 > 1 && <KindAsk title={title} />}</ul>
    </>
  );
}

export default async function StorePage() {
  const [products, works, prices] = await Promise.all([getProducts(), getWorks(), getPrices()]);
  const priceOf = priceBook(prices);
  const single = cheapestTemplate(priceOf), half = priceOf('TEMPLATE-HALF'), all = priceOf('TEMPLATE-ALL'), basic = priceOf('UNDANGAN-BASIC');
  const free = works.filter((work) => work.is_free && work.live_url);
  // Four works that look different from each other, so the picture shows there is more than one.
  const shown = [...SHOWN.flatMap((slug) => free.find((work) => work.slug === slug) ?? []), ...free.filter((work) => !SHOWN.includes(work.slug))].slice(0, 4);
  const racks: Rack[] = [
    ...(products.length > 0 ? [{ id: 'buku', name: 'Buku dan jurnal', picture: <span className="rack-pic is-books">{products.slice(0, 3).map((product) => product.cover && <img key={product.slug} src={small(product.cover)} alt="" loading="lazy" decoding="async" />)}</span>,
      content: <section className="wrap" aria-labelledby="siap-pakai"><Shelf products={products} /><ol className="buy-steps" aria-label="Cara membeli">{BUYING.map((step) => <li key={step.title}><Sign name={step.icon} />{step.title}</li>)}</ol></section> }] : []),
    { id: 'template', name: 'Template website', picture: <span className="rack-pic is-web"><img src="/kecil/contoh/model-w-9.webp" alt="" loading="lazy" decoding="async" /><img src="/kecil/contoh/model-w-7.webp" alt="" loading="lazy" decoding="async" /></span>,
      content: (
        <section className="wrap" aria-labelledby="rak-template">
          <div className="shelf-head">
            <div className="hinted"><h2 id="rak-template">Template website</h2><Hint>Buka salah satu untuk mencobanya. Setiap template punya kode, sebutkan kodenya waktu membeli beberapa sekaligus. Berkasnya dikirim setelah lunas, lalu kamu ganti sendiri nama, tulisan, dan fotonya.</Hint></div>
            <div className="rack-sums"><PromoNote prices={[single, half, all]} /><span>{single.from ? 'Mulai' : 'Satu'} <Was price={single} /><strong>{rupiah(single.price)}</strong></span><a className="rack-pack" href={whatsappLink(`Halo Ruang Digital, saya mau membeli ${HALF} template website (${rupiah(half.price)}). Kode yang saya pilih: `)}><span>{`Pilih ${HALF}`}</span><Was price={half} /><strong>{rupiah(half.price)}</strong></a><a className="rack-pack is-full" href={whatsappLink(`Halo Ruang Digital, saya mau membeli semua template website (${rupiah(all.price)}).`)}><span>{`Semua ${TEMPLATE_CODES.length}`}</span><Was price={all} /><strong>{rupiah(all.price)}</strong></a></div>
          </div>
          <Few className="model-list" count={TEMPLATE_CODES.length}>{TEMPLATE_CODES.map((code) => <li key={code}><ModelCard model={findModel(code)!} heading="h3" price={<><Was price={priceOf(code)} />{rupiah(priceOf(code).price)}</>} /></li>)}</Few>
        </section>
      ) },
    { id: 'undangan', name: 'Undangan digital', picture: <span className="rack-pic is-invite"><img src="/kecil/contoh/undangan/mawar.webp" alt="" loading="lazy" decoding="async" /><img src="/kecil/contoh/undangan/payung.webp" alt="" loading="lazy" decoding="async" /><img src="/kecil/contoh/undangan/lampion.webp" alt="" loading="lazy" decoding="async" /></span>,
      content: (
        <section className="wrap" aria-label="Undangan digital">
          <Kinds shelves={{ nikah: <InviteShelf kind="nikah" basic={basic} />, 'ulang-tahun': <InviteShelf kind="ulang-tahun" basic={basic} />, aqiqah: <InviteShelf kind="aqiqah" basic={basic} />, khitanan: <InviteShelf kind="khitanan" basic={basic} />, wisuda: <InviteShelf kind="wisuda" basic={basic} />, syukuran: <InviteShelf kind="syukuran" basic={basic} />, pengajian: <InviteShelf kind="pengajian" basic={basic} /> }} />
          <Packs prices={prices} />
        </section>
      ) },
    ...(free.length > 0 ? [{ id: 'gratis', name: 'Aplikasi gratis', picture: <span className="rack-pic is-free">{shown.map((work) => <img key={work.id} src={small(work.image)} alt="" loading="lazy" decoding="async" />)}</span>,
      content: (
        <section className="wrap" aria-labelledby="rak-gratis">
          <div className="shelf-head"><h2 id="rak-gratis">Aplikasi gratis</h2></div>
          <ul className="free-shelf">{free.map((work) => (
            <li key={work.id}><Link href={`/portfolio/${work.slug}`}><img src={small(work.image)} alt="" loading="lazy" decoding="async" /><strong>{work.title}</strong></Link></li>
            ))}
            <li className="free-more"><Link href="/portfolio"><strong>Lihat semua karya</strong></Link></li>
          </ul>
        </section>
      ) }] : []),
  ];
  return (
    <>
    <Page name="etalase">
      <section className="wrap page-head store-head"><h1>Etalase</h1><Link href="/boxqu" className="box-door"><svg viewBox="0 0 44 40" aria-hidden="true"><path fill="#B98750" d="M22 16 40 10v20L22 38z" /><path fill="#D3A26A" d="M22 16 4 10v20l18 8z" /><path fill="#8A6033" d="M4 10 22 4l18 6-18 6z" /><path fill="#E0B27B" d="M4 10 22 16l-5 6L0 15.500zM40 10 22 16l5 6 17-6.500z" /><path fill="#A3FF3F" d="m16 3 8-2 4 8-8 3z" /></svg>Buka BoxQu</Link></section>
      <Racks racks={racks} />
      <Closing title="Belum ada yang pas? Kami buatkan." />
    </Page>
    <Support />
    </>
  );
}
