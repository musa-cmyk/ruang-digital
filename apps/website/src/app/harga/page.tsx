import type { Metadata } from 'next';
import Link from 'next/link';
import { FIXED_PRICES, rupiah, STARTING_PRICES, TERMS, type PriceLine } from '@ruang-digital/business';
import { Page } from '@/components/motion/Page';
import { TERM_DRAWINGS } from '@/components/price/art';
import { whatsappLink } from '@/lib/site';

export const metadata: Metadata = { title: 'Harga', description: 'Harga website dan aplikasi, uang muka, revisi, dan ketentuan pengerjaan di Ruang Digital.', alternates: { canonical: '/harga' } };

const PHOTOS: Partial<Record<PriceLine['art'], string>> = { one: 'laptop', five: 'diskusi', sheet: 'guru', app: 'baut', shop: 'anyaman' };
const Line = ({ line, from }: { line: PriceLine; from?: boolean }) => (
  <li>{PHOTOS[line.art] && <span className="price-photo"><img src={`/foto/${PHOTOS[line.art]}.webp`} alt="" width={1000} height={600} decoding="async" /></span>}<div><h3>{line.name}</h3><p className="price-sum">{from && <span>mulai</span>}<strong>{rupiah(line.price)}</strong>{line.unit && <span>{line.unit}</span>}</p><p>{line.about}</p></div></li>
);

export default function PricePage() {
  return (
    <Page name="harga">
      <section className="wrap page-head is-split">
        <h1>Harga dan ketentuan</h1>
        <p className="lead">Harga perkenalan, berlaku sama untuk semua. Biaya domain belum termasuk.</p>
      </section>
      <div className="wrap prices">
        <section aria-labelledby="pas">
          <h2 id="pas">Harga pas</h2>
          <ul className="price-main">{FIXED_PRICES.slice(0, 2).map((line) => <Line key={line.name} line={line} />)}</ul>
          <ul className="price-extra">{FIXED_PRICES.slice(2).map((line) => <Line key={line.name} line={line} />)}</ul>
        </section>
        <section aria-labelledby="mulai">
          <h2 id="mulai">Tergantung isinya</h2>
          <p>Harga akhirnya ditulis di penawaran, setelah kebutuhanmu jelas.</p>
          <ul className="price-from">{STARTING_PRICES.map((line) => <Line key={line.name} line={line} from />)}</ul>
        </section>
        <section className="price-terms" aria-labelledby="ketentuan">
          <h2 id="ketentuan">Ketentuan</h2>
          <ul>{TERMS.map((term, index) => <li key={term.title}><svg viewBox="0 0 80 80" aria-hidden="true">{TERM_DRAWINGS[index]}</svg><div><h3>{term.title}</h3><p>{term.text}</p></div></li>)}</ul>
          <p>Harga di penawaran yang sudah kamu setujui tidak berubah, walaupun daftar ini nanti diperbarui.</p>
        </section>
        <section className="price-next">
          <h2>Sudah cocok?</h2>
          <div className="actions"><Link href="/request?pintu=pesan" className="button water button-dark">Isi formulir pesanan</Link><Link href="/model" className="button water button-line">Lihat model contoh</Link><a href={whatsappLink('Halo Ruang Digital, saya mau bertanya soal harga.')} className="button water button-line">Tanya dulu</a></div>
        </section>
      </div>
    </Page>
  );
}
