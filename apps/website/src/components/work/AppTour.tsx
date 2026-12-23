'use client';

import { useEffect, useState } from 'react';
import { useAutoplay } from './useAutoplay';

const SECONDS = 6;
const STEPS = [
  { id: 'permintaan', title: 'Permintaan masuk', text: 'Form di situs ini langsung masuk ke aplikasi, tanpa disalin ulang.', alt: 'Halaman Inbox berisi pesan calon klien dari situs' },
  { id: 'penawaran', title: 'Penawaran dibuat', text: 'Isi pekerjaan dan harganya tertulis, lalu mendapat nomor resmi.', alt: 'Halaman penawaran dengan rincian pekerjaan dan total harga' },
  { id: 'proyek', title: 'Pekerjaan dipantau', text: 'Kemajuan dihitung dari tugas yang selesai, bukan dikira-kira.', alt: 'Halaman proyek dengan tahap, tugas, dan persentase kemajuan' },
  { id: 'invoice', title: 'Klien membayar', text: 'Klien membuka satu tautan untuk melihat tagihan dan cara bayarnya.', alt: 'Halaman invoice untuk klien dengan jumlah tagihan' },
  { id: 'dashboard', title: 'Semua terlihat', text: 'Setiap pagi cukup buka satu halaman untuk tahu apa yang harus dikerjakan.', alt: 'Dashboard berisi ringkasan uang, daftar yang perlu ditangani, dan grafik' },
];

/** Ruang Digital's own control app, walking through one job from request to payment. */
export function AppTour() {
  const { ref, wanted, setWanted, playing } = useAutoplay<HTMLDivElement>();
  const [current, setCurrent] = useState(0);
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => setCurrent((current + 1) % STEPS.length), SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [playing, current]);
  return (
    <div ref={ref} className="tour">
      <ol className="tour-steps">
        {STEPS.map((step, index) => (
          <li key={step.id}><button type="button" aria-current={index === current ? 'step' : undefined} onClick={() => { setCurrent(index); setWanted(false); }}>
            <strong>{step.title}</strong><span>{step.text}</span>
            {index === current && <i key={String(playing)} className={playing ? 'tour-time is-running' : 'tour-time'} style={{ animationDuration: `${SECONDS}s` }} aria-hidden="true" />}
          </button></li>
        ))}
      </ol>
      <div className="tour-stage">
        {STEPS.map((step, index) => (
          <picture key={step.id} className={index === current ? 'is-current' : ''} aria-hidden={index !== current}>
            <source media="(max-width:720px)" srcSet={`/karya/${step.id}-hp.webp`} width={780} height={1100} />
            <img src={`/karya/${step.id}.webp`} width={1800} height={1170} alt={step.alt} loading="lazy" decoding="async" />
          </picture>
        ))}
      </div>
      <div className="tour-foot">
        <button type="button" className="play-button" onClick={() => setWanted(!wanted)}>{wanted ? 'Jeda' : 'Putar otomatis'}</button>
        <p>Aplikasi sungguhan, diisi data contoh.</p>
      </div>
    </div>
  );
}
