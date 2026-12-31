'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { tidyName } from '@ruang-digital/business';
import './demo.css';

const FAN = ['w-5', 'w-23', 'w-8'];

/** The invitation on the home page: one name, and it already stands on three websites. */
export function DemoBand() {
  const router = useRouter();
  const [name, setName] = useState('');
  const go = (event: FormEvent) => { event.preventDefault(); try { if (tidyName(name)) sessionStorage.setItem('rd-demo', name.trim()); } catch { /* the page simply starts empty */ } router.push('/demo'); };
  return (
    <section className="wrap-wide section" aria-labelledby="demo-gratis">
      <div className="demo-band">
        <div>
          <h2 id="demo-gratis">Lihat websitemu sebelum memesan</h2>
          <form onSubmit={go}><input value={name} onChange={(event) => setName(event.target.value)} maxLength={28} aria-label="Nama usaha" placeholder="Nama usahamu" autoComplete="organization" /><button type="submit" className="button water button-dark">Buat demo gratis</button></form>
          <p>Tanpa bayar dan tanpa janji apa-apa.</p>
        </div>
        <div className="demo-fan" aria-hidden="true">{FAN.map((code) => <span key={code}><img src={`/kecil/contoh/model-${code}.webp`} alt="" width={640} height={400} loading="lazy" decoding="async" /><b translate="no">{name.trim() || 'Usahamu'}</b></span>)}</div>
      </div>
    </section>
  );
}
