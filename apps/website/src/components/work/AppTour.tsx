'use client';

import { useState } from 'react';

const STEPS = [
  { id: 'permintaan', title: 'Permintaan masuk', alt: 'Halaman Inbox berisi pesan calon klien dari situs' },
  { id: 'penawaran', title: 'Penawaran dibuat', alt: 'Halaman penawaran dengan rincian pekerjaan dan total harga' },
  { id: 'proyek', title: 'Pekerjaan dipantau', alt: 'Halaman proyek dengan tahap, tugas, dan persentase kemajuan' },
  { id: 'invoice', title: 'Klien membayar', alt: 'Halaman invoice untuk klien dengan jumlah tagihan' },
  { id: 'dashboard', title: 'Semua terlihat', alt: 'Dashboard berisi ringkasan uang, daftar yang perlu ditangani, dan grafik' },
];

/** Ruang Digital's own control app, walking through one job from request to payment. */
export function AppTour() {
  const [current, setCurrent] = useState(0);
  return (
    <div className="tour">
      <ol className="tour-steps">
        {STEPS.map((step, index) => (
          <li key={step.id}><button type="button" aria-current={index === current ? 'step' : undefined} onClick={() => setCurrent(index)}>
            <strong>{step.title}</strong>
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
    </div>
  );
}
