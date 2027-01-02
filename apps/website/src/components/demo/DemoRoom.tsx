'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { DEMO_MONTHS, findModel } from '@ruang-digital/business';
import { Sign } from '@/components/layout/Sign';
import { RememberOrder } from '@/components/order/saved';
import type { DemoChoice } from '@/lib/demo';
import { whatsappLink } from '@/lib/site';
import { DemoStage, type HandMade, type StageValues } from './DemoStage';

interface Props { /** This link was not emailed, so he has to keep it himself. */ keep?: boolean; values: StageValues; code: string | null; hand?: HandMade; /** Only behind the secret link. */ own?: { token: string; number: number; until: string; choice: DemoChoice | null; price: string } }

/** The demo over the whole screen, with one bar of ours above it. */
export function DemoRoom({ values, code, hand, own, keep }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [chosen, setChosen] = useState<DemoChoice | null>(own?.choice ?? null);
  const [busy, setBusy] = useState<DemoChoice | null>(null);
  const [problem, setProblem] = useState('');
  const [copied, setCopied] = useState(false);
  const [keeping, setKeeping] = useState(Boolean(keep));
  const model = findModel(code);
  useEffect(() => { document.documentElement.classList.add('is-demo'); return () => document.documentElement.classList.remove('is-demo'); }, []);
  const chat = whatsappLink(`Halo Ruang Digital, saya cocok dengan demo ${values.name}${own ? ` (nomor ${own.number})` : ''}. ${chosen === 'PAID' ? 'Saya mau lanjut yang berbayar.' : 'Saya mau lanjut yang gratis.'}`);

  const copy = async () => { try { await navigator.clipboard.writeText(location.origin + location.pathname); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { /* the address bar still has it */ } };

  async function choose(choice: DemoChoice) {
    if (!own || busy) return;
    setBusy(choice); setProblem('');
    try {
      const response = await fetch('/api/demo/pilih', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: own.token, pilih: choice }) });
      if (response.ok) setChosen(choice); else setProblem(((await response.json().catch(() => ({}))) as { message?: string }).message ?? 'Belum tercatat. Coba lagi sebentar.');
    } catch { setProblem('Koneksi terputus. Coba tekan lagi.'); }
    setBusy(null);
  }

  return (
    <section className="demo-full" aria-label={`Demo ${values.name}`}>
      {own && <RememberOrder token={own.token} title={`Demo ${values.name}`} at="demo" />}
      <div className="demo-bar">
        <Link href="/demo" className="demo-out" aria-label="Tutup demo" title="Tutup demo"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></Link>
        <p><strong><span>Demo</span> <span translate="no">{values.name}</span></strong><span>{own ? `Aktif sampai ${own.until}` : 'Dibuat oleh Ruang Digital'}</span></p>
        {own ? <>
          <button type="button" className="button demo-copy" onClick={copy}>{copied ? 'Tersalin' : 'Salin tautan'}</button>
          <button type="button" className="button water button-lime" onClick={() => dialog.current?.showModal()}>Aku cocok</button>
        </> : <Link href={model ? `/demo?model=${model.code}` : '/demo'} className="button water button-lime">Buat punyaku</Link>}
      </div>
      {own && keeping && <div className="demo-keep" role="status"><p>Simpan tautan ini, supaya demomu bisa dibuka lagi. Kali ini tidak kami kirim lewat email.</p><button type="button" className="button water button-lime" onClick={copy}>{copied ? 'Tersalin' : 'Salin tautan'}</button><button type="button" className="demo-out" aria-label="Tutup pesan" onClick={() => setKeeping(false)}><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button></div>}
      <DemoStage code={code} values={values} hand={hand} label={`Demo ${values.name}`} />
      {own && <dialog ref={dialog} className="demo-ask" aria-labelledby="demo-lanjut" onClick={(event) => { if (event.target === dialog.current) dialog.current?.close(); }}>
        <div>
          <button type="button" className="demo-out" aria-label="Tutup" onClick={() => dialog.current?.close()}><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
          {chosen ? <div className="demo-done" role="status">
            <h2>{chosen === 'FREE' ? 'Siap, kita lanjutkan gratis' : 'Siap, kita lanjutkan'}</h2>
            <p>{chosen === 'FREE' ? 'Kirim harga, menu, atau foto usahamu lewat WhatsApp. Kita isi bersama sampai jadi.' : 'Isi formulir pesanannya, atau bicarakan dulu lewat WhatsApp.'}</p>
            <div className="actions">{chosen === 'PAID' && <Link href={`/request?pintu=pesan&layanan=website${model ? `&model=${model.code}` : ''}`} className="button water button-dark">Isi formulir pesanan</Link>}<a href={chat} target="_blank" rel="noopener noreferrer" className={`button water ${chosen === 'PAID' ? 'button-line' : 'button-dark'}`}><Sign name="whatsapp" size={20} />Chat WhatsApp</a></div>
            <button type="button" className="demo-change" onClick={() => setChosen(null)}>Ganti pilihan</button>
          </div> : <>
            <h2 id="demo-lanjut">Mau dilanjutkan yang mana?</h2>
            <div className="demo-ways">
              <div><h3>Gratis</h3><strong>Rp0</strong><ul><li>Satu halaman, isinya kamu yang siapkan</li><li>Alamatnya di ruangdigital-id.pages.dev</li><li>Ada tulisan Dibuat oleh Ruang Digital</li><li>{`Aktif ${DEMO_MONTHS} bulan setelah kamu menulis ulasan apa adanya`}</li></ul><button type="button" className="button water button-dark" disabled={busy !== null} onClick={() => void choose('FREE')}>{busy === 'FREE' ? 'Mencatat…' : 'Pilih yang gratis'}</button></div>
              <div><h3>Berbayar</h3><strong>{own.price}</strong><ul><li>Isi dan fotonya kami rapikan</li><li>Bisa memakai alamat sendiri</li><li>Tanpa tulisan kami, dua kali revisi</li><li>Garansi 30 hari, semua berkasnya milikmu</li></ul><button type="button" className="button water button-line" disabled={busy !== null} onClick={() => void choose('PAID')}>{busy === 'PAID' ? 'Mencatat…' : 'Pilih yang berbayar'}</button></div>
            </div>
            {problem && <p className="field-error" role="alert">{problem}</p>}
          </>}
        </div>
      </dialog>}
    </section>
  );
}
