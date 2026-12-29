import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { cheapestTemplate, COMPONENT_PACKS, FIXED_PRICES, HALF_COUNT, priceBook, rupiah, STARTING_PRICES, TEMPLATE_CODES, TERMS, type Price, type PriceLine } from '@ruang-digital/business';
import { Hint } from '@/components/layout/Hint';
import { Page } from '@/components/motion/Page';
import { TERM_DRAWINGS } from '@/components/price/art';
import { PromoNote, Was } from '@/components/price/Was';
import { getPrices } from '@/lib/prices';
import { whatsappLink } from '@/lib/site';

export const revalidate = 300;
export const metadata: Metadata = { title: 'Harga', description: 'Harga template, website, dan aplikasi, uang muka, revisi, dan ketentuan pengerjaan di Ruang Digital.', alternates: { canonical: '/harga' } };

const [one, five, ...extras] = FIXED_PRICES;
const [sheet, app, shop] = STARTING_PRICES;
const shot = (code: string) => <img src={`/contoh/model-${code}.webp`} alt="" width={960} height={600} decoding="async" />;
const mark = { viewBox: '0 0 24 24', width: 22, height: 22, fill: 'none', stroke: 'currentColor', strokeWidth: 3, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;

const PARTS = ['Desain siap pakai', 'Kami isi dan tayangkan', 'Login, data, dan laporan'];
/** The three ways grow by one part each, so they can be compared at a glance. */
const Parts = ({ count }: { count: number }) => <ul className="pack-has">{PARTS.map((part, index) => <li key={part} className={index < count ? undefined : 'is-off'}><svg {...mark}><path d={index < count ? 'm5 12.500 4.500 4.500L19 7' : 'M7 12h10'} /></svg>{index < count ? part : <><span className="sr-only">Tidak termasuk: </span>{part}</>}</li>)}</ul>;
const Sum = ({ name, price, from, about }: { name: string; price: Price; from?: boolean; about?: string }) => <li><div className="hinted"><p>{name}</p>{about && <Hint>{about}</Hint>}</div><strong><Was price={price} />{from && <small>mulai</small>}{rupiah(price.price)}</strong></li>;
const Pack = ({ name, about, look, scene, count, sums, children }: { name: string; about: string; look?: string; scene: ReactNode; count: number; sums: ReactNode; children: ReactNode }) => (
  <li className={look ? `pack ${look}` : 'pack'}>
    {scene}
    <div className="pack-body"><div className="hinted"><h2>{name}</h2><Hint>{about}</Hint></div><Parts count={count} /><ul className="pack-sums">{sums}</ul>{children}</div>
  </li>
);

export default async function PricePage() {
  const priceOf = priceBook(await getPrices());
  const single = cheapestTemplate(priceOf), half = priceOf('TEMPLATE-HALF'), all = priceOf('TEMPLATE-ALL');
  const job = (line: PriceLine) => priceOf(`JASA-${line.art.toUpperCase()}`);
  return (
    <Page name="harga">
      <section className="wrap page-head"><div className="hinted"><h1>Mau pesan yang mana?</h1><Hint>Harga perkenalan, berlaku sama untuk semua. Belum termasuk domain, yang mengikuti harga penyedia.</Hint></div><PromoNote prices={[single, half, all, ...[...FIXED_PRICES, ...STARTING_PRICES].map(job)]} /></section>
      <div className="wrap prices">
        <ul className="packs">
          <Pack name="Template saja" about="Berkasnya kamu terima setelah lunas, lalu kamu ganti sendiri nama, tulisan, dan fotonya." count={1}
            scene={<div className="pack-scene is-fan">{shot('w-14')}{shot('w-12')}{shot('w-8')}{shot('w-7')}{shot('w-10')}</div>}
            sums={<><Sum name="Satu template" price={single} from={single.from} /><Sum name={`Pilih ${HALF_COUNT} template`} about={`Ditambah ${COMPONENT_PACKS.HALF.count} komponen siap salin.`} price={half} /><Sum name={`Semua, ${TEMPLATE_CODES.length} template`} about={`Ditambah ${COMPONENT_PACKS.ALL.count} komponen siap salin. Template baru yang menyusul ikut terbuka.`} price={all} /></>}>
            <Link href="/beli" className="button water button-line">Pilih template</Link>
          </Pack>
          <Pack name="Tampilan jadi" about="Website yang sudah berisi dan bisa dibuka orang. Pesanan pengunjung masuk lewat WhatsApp, belum ada login." look="is-lime" count={2}
            scene={<div className="pack-scene is-site"><div className="pack-site">{shot('w-5')}</div><div className="pack-phone"><img src="/contoh/hp-w-5.webp" alt="" width={320} height={692} decoding="async" /></div></div>}
            sums={<><Sum name="Satu halaman" price={job(one!)} about={one!.about} /><Sum name="Sampai 5 halaman" price={job(five!)} /></>}>
            <Link href="/request?pintu=pesan&layanan=website" className="button water button-dark">Pesan tampilan</Link>
          </Pack>
          <Pack name="Siap pakai" about="Aplikasi yang menyimpan data dan dipakai bekerja setiap hari. Harga akhirnya ditulis di penawaran, setelah kebutuhanmu jelas." look="is-navy" count={3}
            scene={<div className="pack-scene is-app"><div className="pack-site">{shot('k-1')}</div><div className="pack-site">{shot('k-2')}</div></div>}
            sums={<><Sum name="Google Sheets" price={job(sheet!)} about={sheet!.about} from /><Sum name="Aplikasi web" price={job(app!)} about={app!.about} from /><Sum name="Toko online" price={job(shop!)} about={shop!.about} from /></>}>
            <Link href="/request?pintu=pesan" className="button water button-lime">Ceritakan kebutuhanmu</Link>
          </Pack>
        </ul>
        <section className="pack-extra" aria-labelledby="tambahan">
          <h2 id="tambahan">Tambahan</h2>
          <ul>{extras.map((line) => <li key={line.name}><div className="hinted"><h3>{line.name}</h3><Hint>{line.about}</Hint></div><p className="price-sum"><Was price={job(line)} /><strong>{rupiah(job(line).price)}</strong><span>{line.unit}</span></p></li>)}</ul>
        </section>
        <section className="price-terms" aria-labelledby="ketentuan">
          <div className="hinted"><h2 id="ketentuan">Ketentuan</h2><Hint>Berlaku untuk pesanan yang kami kerjakan. Harga di penawaran yang sudah kamu setujui tidak berubah, walaupun daftar ini nanti diperbarui.</Hint></div>
          <ul>{TERMS.map((term, index) => <li key={term.title}><svg viewBox="0 0 80 80" aria-hidden="true">{TERM_DRAWINGS[index]}</svg><div className="hinted"><h3>{term.title}</h3><Hint>{term.text}</Hint></div></li>)}</ul>
        </section>
        <section className="price-next">
          <h2>Masih ragu?</h2>
          <div className="actions"><Link href="/model" className="button water button-line">Lihat model contoh</Link><a href={whatsappLink('Halo Ruang Digital, saya mau bertanya soal harga.')} className="button water button-dark">Tanya dulu</a></div>
        </section>
      </div>
    </Page>
  );
}
