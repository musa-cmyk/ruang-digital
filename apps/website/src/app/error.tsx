'use client';

import { whatsappLink } from '@/lib/site';

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="wrap page-head">
      <h1>Halaman gagal dimuat</h1>
      <p className="lead">Coba muat lagi. Kalau masih gagal, hubungi kami lewat WhatsApp.</p>
      <div className="actions">
        <button type="button" className="button water button-dark" onClick={reset}>Muat lagi</button>
        <a className="button water button-line" href={whatsappLink()}>Chat WhatsApp</a>
      </div>
    </section>
  );
}
