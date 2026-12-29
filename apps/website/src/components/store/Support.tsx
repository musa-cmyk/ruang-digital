'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { QrisCode } from '@ruang-digital/ui/components/qris-code';
import { Sign } from '@/components/layout/Sign';
import { SaveQris } from '@/components/pay/QrisPay';
import { whatsappLink } from '@/lib/site';

type Qris = { payload: string; name: string } | null;
/** A round button in the corner of the store. It opens a small sheet for people who want to support the free apps. */
export function Support() {
  const [open, setOpen] = useState(false);
  const [qris, setQris] = useState<Qris | 'loading' | 'failed'>('loading');
  const button = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const asked = useRef(false);

  useEffect(() => {
    if (!open) return;
    if (!asked.current) {
      asked.current = true;
      fetch('/api/dukung').then(async (response) => { if (!response.ok) throw new Error(); setQris(((await response.json()) as { qris: Qris }).qris); }).catch(() => { asked.current = false; setQris('failed'); });
    }
    sheet.current?.focus({ preventScroll: true });
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape') { setOpen(false); button.current?.focus(); } };
    const away = (event: PointerEvent) => { if (!sheet.current?.contains(event.target as Node) && !button.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener('keydown', key);
    document.addEventListener('pointerdown', away);
    return () => { document.removeEventListener('keydown', key); document.removeEventListener('pointerdown', away); };
  }, [open]);

  return (
    <div className={open ? 'support is-open' : 'support'}>
      <div ref={sheet} id="dukung" className="support-sheet" role="dialog" aria-labelledby="dukung-judul" tabIndex={-1} inert={!open}>
        <h2 id="dukung-judul">Dukung pengembangan</h2>
        <p>Aplikasi gratis tetap gratis. Kalau terbantu, kamu boleh ikut mendukung, berapa pun.</p>
        {qris === 'loading' ? <div className="support-code is-waiting" role="status"><span className="sr-only">Memuat kode QRIS</span></div>
          : qris && qris !== 'failed' ? <><div className="support-code"><QrisCode payload={qris.payload} label="Kode QRIS" /></div><div className="support-name"><span><strong>QRIS</strong> <span translate="no">{qris.name}</span></span><SaveQris payload={qris.payload} name={qris.name} /></div></>
          : <a className="button water button-dark" href={whatsappLink('Halo Ruang Digital, saya mau mendukung pengembangan aplikasi gratis.')}>Dukung lewat WhatsApp</a>}
        <div className="support-more"><Link href="/ulasan"><Sign name="star" size={20} />Beri ulasan</Link><a href={whatsappLink('Halo Ruang Digital, saya punya saran untuk aplikasi gratisnya: ')}><Sign name="chat" size={20} />Kirim saran</a></div>
      </div>
      <button ref={button} type="button" className="support-button" aria-expanded={open} aria-controls="dukung" aria-label={open ? 'Tutup' : 'Dukung pengembangan'} onClick={() => setOpen(!open)}><Sign name="heart" size={26} /><Sign name="close" size={26} /></button>
    </div>
  );
}
