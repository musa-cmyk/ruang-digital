import type { Metadata } from 'next';
import { Page } from '@/components/motion/Page';
import Link from 'next/link';
import { SITE, whatsappLink } from '@/lib/site';
import { DemoBand } from '@/components/demo/DemoBand';
import { Doors } from '@/components/home/Doors';
import { Journey } from '@/components/home/Journey';
import { Steps } from '@/components/home/Steps';
import { VoiceRows } from '@/components/home/VoiceRows';
import { ServicePanels } from '@/components/home/ServicePanels';
import { Showroom } from '@/components/home/showroom/Showroom';
import { Headline } from '@/components/language/Headline';
import { Closing } from '@/components/layout/Closing';
import { findModel, type Model } from '@ruang-digital/business';
import { Sign } from '@/components/layout/Sign';
import { ModelRows } from '@/components/model/ModelRows';
import { getTestimonials } from '@/lib/testimonials';

export const revalidate = 300;
export const metadata: Metadata = { alternates: { canonical: '/' } };

const HEADLINE = 'Website dan aplikasi yang mengikuti cara kerjamu';

const STEPS = [
  { icon: 'send', title: 'Kirim kebutuhan' },
  { icon: 'talk', title: 'Bahas bersama' },
  { icon: 'paper', title: 'Terima penawaran' },
  { icon: 'look', title: 'Coba versi awal' },
  { icon: 'handover', title: 'Serah terima' },
] as const;

const QUESTIONS = [
  { q: 'Berapa biayanya?', a: 'Website satu halaman Rp300.000 dan website profil Rp750.000. Aplikasi dan toko online tergantung isinya, jadi kami kirim penawaran tertulis dulu. Daftar lengkapnya ada di halaman Harga.' },
  { q: 'Berapa lama pengerjaannya?', a: 'Perkiraan waktunya tertulis di penawaran, karena website satu halaman dan aplikasi kasir jelas berbeda.' },
  { q: 'Saya belum paham teknologi. Bisa?', a: 'Bisa. Ceritakan saja pekerjaan sehari-harimu dengan bahasa biasa. Kami yang menerjemahkannya ke bentuk website atau aplikasi.' },
  { q: 'Apa yang perlu disiapkan?', a: 'Cukup cerita singkat soal usaha atau lembagamu dan masalah yang mau dibereskan. Foto, logo, dan data barang bisa menyusul.' },
  { q: 'Kalau ada yang rusak setelah selesai?', a: 'Kesalahan dari pekerjaan kami diperbaiki gratis selama 30 hari setelah serah terima. Fitur baru atau perubahan isi dihitung sebagai pekerjaan terpisah.' },
  { q: 'Kodenya jadi milik siapa?', a: 'Setelah lunas, kode yang dibuat untukmu menjadi milikmu. Pengecualiannya template yang juga kami jual ke orang lain: kamu boleh memakainya, tapi templatenya tetap milik kami.' },
  { q: 'Apakah ada biaya tahunan?', a: 'Ada kalau kamu memakai domain sendiri atau server berbayar. Biaya itu kamu yang menanggung, dan kami tulis di penawaran sejak awal.' },
];

const pick = (codes: string) => codes.split(' ').map((code) => findModel(code)!);
/** Every model has a place, with photos and drawings mixed. */
const ROWS: [Model[], Model[]] = [pick('W-5 K-1 W-7 W-12 W-11 T-2 W-14 W-1 S-1 W-3'), pick('W-8 W-9 W-6 W-10 K-2 W-4 W-13 T-1 E-1 W-2')];

export default async function HomePage() {
  const voices = await getTestimonials();
  return (
    <Page name="beranda">
      <section className="hero">
        <div className="wrap hero-text">
          <Headline id={HEADLINE} en="Websites and apps that follow the way you work" />
          <div className="actions">
            <Link href="/request" className="button water button-dark">Kirim kebutuhan</Link>
            <Link href="/portfolio" className="button water button-line">Lihat karya</Link>
          </div>
        </div>
        <Doors />
      </section>
      <Journey />
      <section className="wrap section" aria-labelledby="layanan">
        <div className="section-head">
          <h2 id="layanan">Yang bisa kami buatkan</h2>
        </div>
        <ServicePanels />
      </section>
      <div className="wrap-wide"><Showroom /></div>
      <DemoBand />
      <section className="section" aria-labelledby="template">
        <div className="wrap rows-head">
          <h2 id="template">Template yang sudah berjalan</h2>
          <Link href="/model" className="button water button-line">Lihat semua model</Link>
        </div>
        <ModelRows rows={ROWS} />
      </section>
      <section className="steps-band" id="cara-kerja" aria-labelledby="judul-cara">
        <div className="wrap section">
          <h2 id="judul-cara">Dari cerita sampai siap dipakai</h2>
          <Steps steps={[...STEPS]} />
        </div>
      </section>
      {voices.length > 0 && (
        <section className="section voice-section" id="kata-pelanggan" aria-labelledby="judul-kata">
          <div className="wrap"><h2 id="judul-kata">Kata mereka yang sudah memakai</h2></div>
          <VoiceRows voices={voices} />
        </section>
      )}
      <section className="wrap section faq" aria-labelledby="tanya">
        <div className="faq-side">
          <h2 id="tanya">Yang sering ditanyakan</h2>
          <a href={whatsappLink()} className="button water button-line"><Sign name="whatsapp" size={20} />Tanya {SITE.owner}</a>
        </div>
        <div>{QUESTIONS.map(item => <details key={item.q}><summary>{item.q}<span className="water faq-mark" aria-hidden="true"><i /></span></summary><p>{item.a}</p></details>)}</div>
      </section>
      <Closing title="Pekerjaan apa yang paling ingin kamu bereskan?" />
    </Page>
  );
}
