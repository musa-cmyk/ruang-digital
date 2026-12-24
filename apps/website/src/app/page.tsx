import type { Metadata } from 'next';
import Link from 'next/link';
import { Showroom } from '@/components/home/Showroom';
import { AppTour } from '@/components/work/AppTour';
import { WorkCard } from '@/components/work/WorkCard';
import { getWorks } from '@/lib/portfolio';
import { SERVICES } from '@/lib/services';
import { whatsappLink } from '@/lib/site';

export const revalidate = 300;
export const metadata: Metadata = { alternates: { canonical: '/' } };

const STEPS = [
  { title: 'Kirim kebutuhan', text: 'Isi form singkat atau chat WhatsApp. Belum perlu tahu istilah teknisnya.' },
  { title: 'Bahas bersama', text: 'Kami tanya cara kerjamu sekarang dan bagian mana yang paling merepotkan.' },
  { title: 'Terima penawaran', text: 'Isi pekerjaan, waktu, biaya, dan jatah revisi tertulis sebelum mulai.' },
  { title: 'Lihat hasilnya bertahap', text: 'Kamu mencoba versi awal dan memberi catatan sebelum versi akhirnya selesai.' },
  { title: 'Serah terima', text: 'Hasil akhir diserahkan bersama akses dan penjelasan cara memakainya.' },
];

const QUESTIONS = [
  { q: 'Berapa biayanya?', a: 'Tergantung isi pekerjaannya. Setelah kebutuhanmu jelas, kami kirim penawaran tertulis. Kamu bebas menolak atau meminta isinya disesuaikan.' },
  { q: 'Berapa lama pengerjaannya?', a: 'Perkiraan waktunya tertulis di penawaran, karena website satu halaman dan aplikasi kasir jelas berbeda.' },
  { q: 'Saya belum paham teknologi. Bisa?', a: 'Bisa. Ceritakan saja pekerjaan sehari-harimu dengan bahasa biasa. Kami yang menerjemahkannya ke bentuk website atau aplikasi.' },
  { q: 'Apa yang perlu disiapkan?', a: 'Cukup cerita singkat soal usaha atau lembagamu dan masalah yang mau dibereskan. Foto, logo, dan data barang bisa menyusul.' },
];

export default async function HomePage() {
  const works = (await getWorks()).slice(0, 2);
  return (
    <>
      <section className="wrap hero">
        <h1>Website dan aplikasi yang mengikuti cara kerjamu</h1>
        <div className="hero-side">
          <p className="lead">Untuk toko, sekolah, dan usaha yang ingin pekerjaannya lebih rapi. Ceritakan kebutuhanmu, kami yang membuatkan.</p>
          <div className="actions">
            <Link href="/request" className="button button-lime">Kirim kebutuhan</Link>
            <a href={whatsappLink()} className="button button-line">Chat WhatsApp</a>
          </div>
        </div>
      </section>
      <div className="wrap-wide"><Showroom /></div>
      <section className="wrap section" aria-labelledby="layanan">
        <h2 id="layanan">Yang bisa kami buatkan</h2>
        <ul className="service-list">
          {SERVICES.map(service => (
            <li key={service.id}><Link href={`/services#${service.id}`}><h3>{service.title}</h3><p>{service.summary}</p></Link></li>
          ))}
        </ul>
      </section>
      <section className="tour-band" aria-labelledby="karya">
        <div className="wrap section">
          <div className="tour-head">
            <h2 id="karya">Kami pakai buatan sendiri</h2>
            <p className="lead">Ini Ruang Digital, aplikasi yang mengurus pekerjaan kami. Lihat satu pesanan berjalan dari pesan masuk sampai dibayar.</p>
          </div>
          <AppTour />
          {works.length > 0 && <ul className="works">{works.slice(0, 4).map((work) => <li key={work.id}><WorkCard work={work} /></li>)}</ul>}
          <Link href="/portfolio" className="button button-line tour-more">Lihat semua karya</Link>
        </div>
      </section>
      <section className="steps-band" id="cara-kerja" aria-labelledby="judul-cara">
        <div className="wrap section">
          <h2 id="judul-cara">Dari cerita sampai siap dipakai</h2>
          <ol className="steps">{STEPS.map(step => <li key={step.title}><h3>{step.title}</h3><p>{step.text}</p></li>)}</ol>
        </div>
      </section>
      <section className="wrap section faq" aria-labelledby="tanya">
        <h2 id="tanya">Yang sering ditanyakan</h2>
        <div>{QUESTIONS.map(item => <details key={item.q}><summary>{item.q}</summary><p>{item.a}</p></details>)}</div>
      </section>
      <section className="closing">
        <div className="wrap closing-row">
          <h2>Pekerjaan apa yang paling ingin kamu bereskan?</h2>
          <Link href="/request" className="button button-dark">Kirim kebutuhan</Link>
        </div>
      </section>
    </>
  );
}
