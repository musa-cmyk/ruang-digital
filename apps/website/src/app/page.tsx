import type { Metadata } from 'next';
import { Page } from '@/components/motion/Page';
import Link from 'next/link';
import { SITE, whatsappLink } from '@/lib/site';
import { Room } from '@/components/home/Room';
import { Steps } from '@/components/home/Steps';
import { ReviewIcon } from '@/components/home/ReviewIcon';
import { VoiceRows } from '@/components/home/VoiceRows';
import { ServicePanels } from '@/components/home/ServicePanels';
import { Showroom } from '@/components/home/showroom/Showroom';
import { Headline } from '@/components/language/Headline';
import { Closing } from '@/components/layout/Closing';
import { MODELS } from '@ruang-digital/business';
import { ModelCard } from '@/components/model/ModelCard';
import { AppTour } from '@/components/work/AppTour';
import { getWorks } from '@/lib/portfolio';
import { getTestimonials } from '@/lib/testimonials';

export const revalidate = 300;
export const metadata: Metadata = { alternates: { canonical: '/' } };

const HEADLINE = 'Website dan aplikasi yang mengikuti cara kerjamu';

const STEPS = [
  { title: 'Kirim kebutuhan', text: 'Isi form singkat atau chat WhatsApp. Belum perlu tahu istilah teknisnya.' },
  { title: 'Bahas bersama', text: 'Kami tanya cara kerjamu sekarang dan bagian mana yang paling merepotkan.' },
  { title: 'Terima penawaran', text: 'Isi pekerjaan, waktu, biaya, dan jatah revisi tertulis sebelum mulai.' },
  { title: 'Lihat hasilnya bertahap', text: 'Kamu mencoba versi awal dan memberi catatan sebelum versi akhirnya selesai.' },
  { title: 'Serah terima', text: 'Hasil akhir diserahkan bersama akses dan penjelasan cara memakainya.' },
];

const QUESTIONS = [
  { q: 'Berapa biayanya?', a: 'Website satu halaman Rp300.000 dan website profil Rp750.000. Aplikasi dan toko online tergantung isinya, jadi kami kirim penawaran tertulis dulu. Daftar lengkapnya ada di halaman Harga.' },
  { q: 'Berapa lama pengerjaannya?', a: 'Perkiraan waktunya tertulis di penawaran, karena website satu halaman dan aplikasi kasir jelas berbeda.' },
  { q: 'Saya belum paham teknologi. Bisa?', a: 'Bisa. Ceritakan saja pekerjaan sehari-harimu dengan bahasa biasa. Kami yang menerjemahkannya ke bentuk website atau aplikasi.' },
  { q: 'Apa yang perlu disiapkan?', a: 'Cukup cerita singkat soal usaha atau lembagamu dan masalah yang mau dibereskan. Foto, logo, dan data barang bisa menyusul.' },
  { q: 'Kalau ada yang rusak setelah selesai?', a: 'Kesalahan dari pekerjaan kami diperbaiki gratis selama 30 hari setelah serah terima. Fitur baru atau perubahan isi dihitung sebagai pekerjaan terpisah.' },
  { q: 'Kodenya jadi milik siapa?', a: 'Setelah lunas, kode yang dibuat untukmu menjadi milikmu. Pengecualiannya template yang juga kami jual ke orang lain: kamu boleh memakainya, tapi templatenya tetap milik kami.' },
  { q: 'Apakah ada biaya tahunan?', a: 'Ada kalau kamu memakai domain sendiri atau server berbayar. Biaya itu kamu yang menanggung, dan kami tulis di penawaran sejak awal.' },
];

export default async function HomePage() {
  const [works, voices] = await Promise.all([getWorks(), getTestimonials()]);
  return (
    <Page name="beranda">
      <section className="hero">
        <div className="wrap hero-text">
          <Headline id={HEADLINE} en="Websites and apps that follow the way you work" />
          <p className="lead">Untuk toko, sekolah, dan usaha yang ingin pekerjaannya lebih rapi. Ceritakan kebutuhanmu, kami yang membuatkan.</p>
          <div className="actions">
            <Link href="/request" className="button water button-dark">Kirim kebutuhan</Link>
            <Link href="/portfolio" className="button water button-line">Lihat karya</Link>
          </div>
        </div>
        <Room works={works.slice(0, 5)} />
      </section>
      <section className="wrap section" aria-labelledby="layanan">
        <div className="section-head">
          <h2 id="layanan">Yang bisa kami buatkan</h2>
          <p className="lead">Setiap layanan punya contoh yang sudah jadi dan bisa kamu lihat.</p>
        </div>
        <ServicePanels works={works} />
      </section>
      <div className="wrap-wide"><Showroom /></div>
      <section className="wrap section" aria-labelledby="template">
        <div className="section-head">
          <h2 id="template">Template yang sudah berjalan</h2>
          <p className="lead">Pilih satu, coba, lalu minta diubah sesuai usahamu.</p>
        </div>
        <ul className="model-list">{MODELS.filter((model) => model.page).slice(0, 3).map((model) => <li key={model.code}><ModelCard model={model} heading="h3" /></li>)}</ul>
        <Link href="/model" className="button water button-line">Lihat semua model</Link>
      </section>
      <section className="wrap section" aria-labelledby="karya">
        <div className="section-head">
          <h2 id="karya">Kami pakai buatan sendiri</h2>
          <p className="lead">Ini Ruang Digital, aplikasi yang mengurus pekerjaan kami. Lihat satu pesanan berjalan dari pesan masuk sampai dibayar.</p>
        </div>
        <AppTour />
      </section>
      <section className="steps-band" id="cara-kerja" aria-labelledby="judul-cara">
        <div className="wrap section">
          <h2 id="judul-cara">Dari cerita sampai siap dipakai</h2>
          <Steps steps={STEPS} />
        </div>
      </section>
      <section className="section voice-section" id="kata-pelanggan" aria-labelledby="judul-kata">
        <div className="wrap voice-head">
          <h2 id="judul-kata">{voices.length > 0 ? 'Kata mereka yang sudah memakai' : 'Pernah memakai karya kami?'}</h2>
          <Link href="/ulasan" className="button water button-line"><ReviewIcon />Beri ulasan</Link>
        </div>
        {voices.length > 0 && <VoiceRows voices={voices} />}
      </section>
      <section className="wrap section owner" aria-labelledby="pengerja">
        <h2 id="pengerja">Siapa yang mengerjakan</h2>
        <div>
          <p className="owner-name">{SITE.owner}</p>
          <p>Pembuat dan pengelola Ruang Digital. Kamu bicara langsung dengan orang yang mengerjakan proyekmu, dari pesan pertama sampai serah terima.</p>
          <p className="owner-links"><a href={whatsappLink()}>Chat WhatsApp</a><a href={SITE.instagram}>Instagram</a><a href={SITE.tiktok}>TikTok</a></p>
        </div>
      </section>
      <section className="wrap section faq" aria-labelledby="tanya">
        <div className="faq-side">
          <h2 id="tanya">Yang sering ditanyakan</h2>
          <p>Belum terjawab? Tanyakan saja, tidak ada pertanyaan yang terlalu sederhana.</p>
          <a href={whatsappLink()} className="button water button-line">Tanya lewat WhatsApp</a>
        </div>
        <div>{QUESTIONS.map(item => <details key={item.q}><summary>{item.q}<span className="water faq-mark" aria-hidden="true"><i /></span></summary><p>{item.a}</p></details>)}</div>
      </section>
      <Closing title="Pekerjaan apa yang paling ingin kamu bereskan?" />
    </Page>
  );
}
