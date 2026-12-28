import type { Metadata } from 'next';
import Link from 'next/link';
import { FIXED_PRICES, rupiah, STARTING_PRICES, TERMS } from '@ruang-digital/business';
import { Page } from '@/components/motion/Page';
import { whatsappLink } from '@/lib/site';

export const metadata: Metadata = { title: 'Harga', description: 'Harga website dan aplikasi, uang muka, revisi, dan ketentuan pengerjaan di Ruang Digital.', alternates: { canonical: '/harga' } };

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
          <p>Sudah tetap dan tidak ditawar.</p>
          <ul className="price-list">{FIXED_PRICES.map((line) => <li key={line.name}><h3>{line.name}</h3><p className="price-sum"><strong>{rupiah(line.price)}</strong>{line.unit && <span>{line.unit}</span>}</p><p>{line.about}</p></li>)}</ul>
        </section>
        <section aria-labelledby="mulai">
          <h2 id="mulai">Tergantung isinya</h2>
          <p>Harga akhirnya ditulis di penawaran, setelah kebutuhanmu jelas.</p>
          <ul className="price-list">{STARTING_PRICES.map((line) => <li key={line.name}><h3>{line.name}</h3><p className="price-sum"><span>mulai</span><strong>{rupiah(line.price)}</strong></p><p>{line.about}</p></li>)}</ul>
        </section>
        <section className="price-terms" aria-labelledby="ketentuan">
          <h2 id="ketentuan">Ketentuan</h2>
          <ul>{TERMS.map((term) => <li key={term.title}><h3>{term.title}</h3><p>{term.text}</p></li>)}</ul>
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
