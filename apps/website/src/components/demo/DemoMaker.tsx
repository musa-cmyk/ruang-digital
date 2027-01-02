'use client';

import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { DEMO_LIMIT, DEMO_MODELS, DEMO_MONTHS, demoTitle, FILE_BYTES, FILE_LIMIT, normalizePhone, tidyName } from '@ruang-digital/business';
import { rememberOrder } from '@/components/order/saved';
import { useRobot } from '@/components/robot/useRobot';
import { whatsappLink } from '@/lib/site';
import { DemoStage, type StageValues } from './DemoStage';

type Sending = { state: 'idle' } | { state: 'busy'; words: string } | { state: 'failed'; message: string; field?: string };
const FIRST = 'W-5';
const WIDTH = 1240;
const START = { usaha: '', kota: '', judul: '', cerita: '', acuan: '', wa: '', email: '' };
const IMAGE = /^image\/(jpeg|png|webp)$/;
const shot = (code: string) => `/kecil/contoh/model-${code.toLowerCase()}.webp`;
const post = (path: string, body: object) => fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

/** The form on one side, the website itself on the other. What is typed appears in the site a moment later. */
export function DemoMaker() {
  const router = useRouter();
  const robot = useRobot();
  const [custom, setCustom] = useState(false);
  const [code, setCode] = useState<string | null>(FIRST);
  const [text, setText] = useState(START);
  const [show, setShow] = useState(true);
  const [photos, setPhotos] = useState<File[]>([]);
  const [phone, setPhone] = useState(false);
  const [sending, setSending] = useState<Sending>({ state: 'idle' });
  const [seen, setSeen] = useState<StageValues>({ name: 'Nama Usahamu', town: 'Kotamu' });
  const submission = useRef({ id: '', of: '' });
  const strip = useRef<HTMLUListElement>(null);
  const side = useRef<HTMLDivElement>(null);
  const [shrink, setShrink] = useState(1);
  const model = DEMO_MODELS.find((item) => item.code === code) ?? null;
  const titled = !custom && model ? demoTitle(model) : false;

  // A link can bring a choice along: /demo?model=W-8 or /demo?khusus
  useEffect(() => {
    const asked = new URLSearchParams(window.location.search), wanted = asked.get('model')?.toUpperCase();
    if (asked.has('khusus')) { setCustom(true); if (!wanted) setCode(null); }
    if (DEMO_MODELS.some((item) => item.code === wanted)) setCode(wanted!);
    // The name typed on the home page.
    try { const name = sessionStorage.getItem('rd-demo'); if (name) { sessionStorage.removeItem('rd-demo'); setText((now) => ({ ...now, usaha: name })); } } catch { /* starts empty */ }
  }, []);
  useEffect(() => { const list = strip.current, picked = list?.querySelector<HTMLElement>('[aria-pressed=true]'); if (list && picked) list.scrollTo({ left: picked.offsetLeft - list.clientWidth / 2 + picked.clientWidth / 2, behavior: 'smooth' }); }, [code, custom]);
  // On a computer the site is shown at its real width, made smaller to fit beside the form.
  useEffect(() => {
    const box = side.current!, watcher = new ResizeObserver(() => setShrink(matchMedia('(min-width: 901px)').matches ? Math.min(1, (box.clientWidth - 4) / WIDTH) : 1));
    watcher.observe(box);
    return () => watcher.disconnect();
  }, []);
  // The site is drawn again only when the typing pauses.
  useEffect(() => {
    const next = { name: tidyName(text.usaha) ?? 'Nama Usahamu', town: tidyName(text.kota) ?? 'Kotamu', phone: normalizePhone(text.wa), title: titled ? tidyName(text.judul, 60) : null };
    if (JSON.stringify(next) === JSON.stringify(seen)) return;
    const wait = setTimeout(() => setSeen(next), 700);
    return () => clearTimeout(wait);
  }, [text, titled, seen]);

  const set = (key: keyof typeof START, value: string) => { setText((now) => ({ ...now, [key]: value })); if (sending.state === 'failed') setSending({ state: 'idle' }); };
  const field = (key: keyof typeof START) => ({ id: `demo-${key}`, value: text[key], onChange: (event: { target: { value: string } }) => set(key, event.target.value), 'aria-invalid': sending.state === 'failed' && sending.field === key ? true : undefined });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.state === 'busy') return;
    const body = { jenis: custom ? 'khusus' : 'otomatis', model: code, usaha: text.usaha, kota: text.kota, judul: titled ? text.judul : '', cerita: custom ? text.cerita : '', acuan: custom ? text.acuan : '', wa: text.wa, email: text.email, pajang: show, situs: String(new FormData(event.currentTarget).get('situs') ?? '') }, of = JSON.stringify(body);
    if (submission.current.of !== of) submission.current = { id: crypto.randomUUID(), of };
    setSending({ state: 'busy', words: custom ? 'Mengirim…' : 'Menyiapkan…' });
    try {
      const response = await robot.send('/api/demo', { submission: submission.current.id, ...body });
      const result = (await response.json().catch(() => ({}))) as { token?: string; message?: string; field?: string; keep?: boolean };
      if (!response.ok || !result.token) { setSending({ state: 'failed', message: result.message ?? 'Demonya belum tersimpan. Coba lagi sebentar.', field: result.field }); if (result.field) document.getElementById(`demo-${result.field}`)?.focus(); return; }
      rememberOrder(result.token, `Demo ${tidyName(text.usaha) ?? ''}`.trim(), 'demo');
      let missed = 0;
      for (const [index, photo] of (custom ? photos : []).entries()) {
        setSending({ state: 'busy', words: `Mengunggah foto ${index + 1} dari ${photos.length}…` });
        const place = (await post('/api/demo/berkas', { token: result.token, name: photo.name, size: photo.size }).then((answer) => (answer.ok ? answer.json() : null)).catch(() => null)) as { url: string; type: string } | null;
        const put = place && await fetch(place.url, { method: 'PUT', headers: { 'Content-Type': place.type }, body: photo }).catch(() => null);
        if (!put?.ok) missed += 1;
      }
      router.push(`/demo/${result.token}${missed ? `?kurang=${missed}` : result.keep ? '?simpan=1' : ''}`);
    } catch { setSending({ state: 'failed', message: 'Koneksi terputus. Isianmu masih ada, coba tekan lagi.' }); }
  }

  return (
    <form className="demo-room" onSubmit={submit} noValidate>
      <div className="demo-top">
        <h1>Lihat websitemu sebelum memesan</h1>
        <div className="demo-kinds" role="group" aria-label="Cara membuat demo">
          <button type="button" aria-pressed={!custom} onClick={() => { setCustom(false); setCode(code ?? FIRST); }}>Langsung jadi</button>
          <button type="button" aria-pressed={custom} onClick={() => setCustom(true)}>Dibuatkan khusus</button>
        </div>
      </div>
      <ul className="demo-models" ref={strip} aria-label="Pilih model">
        {custom && <li><button type="button" aria-pressed={code === null} onClick={() => setCode(null)}><span className="demo-free">?</span><strong>Kalian pilihkan</strong></button></li>}
        {DEMO_MODELS.map((item) => <li key={item.code}><button type="button" aria-pressed={code === item.code} onClick={() => setCode(item.code)}><img src={shot(item.code)} alt="" width={200} height={125} loading="lazy" decoding="async" /><strong>{item.name}</strong></button></li>)}
      </ul>
      <div className="demo-fields">
        <label>Nama usaha<input {...field('usaha')} maxLength={28} placeholder="Contoh: Dapur Bu Sari" autoComplete="organization" /></label>
        <label>Kota<input {...field('kota')} maxLength={28} placeholder="Contoh: Klaten" autoComplete="address-level2" /></label>
        {titled && <label>Kalimat pembuka (boleh kosong)<input {...field('judul')} maxLength={60} placeholder="Contoh: Masakan rumah, siap antar" /></label>}
        {custom && <>
          <label>Ceritakan usahamu<textarea {...field('cerita')} rows={5} maxLength={2000} placeholder="Jual apa, pembelinya siapa, dan websitenya mau terasa seperti apa." /></label>
          <label>Contoh yang kamu suka (boleh kosong)<textarea {...field('acuan')} rows={2} maxLength={600} placeholder="Tempel tautan website atau Instagram" /></label>
          <div className="demo-photos">
            {photos.length > 0 && <ul>{photos.map((photo, index) => <li key={`${photo.name}-${index}`}><span translate="no">{photo.name}</span><button type="button" onClick={() => setPhotos(photos.filter((_, place) => place !== index))} aria-label={`Hapus ${photo.name}`}>Hapus</button></li>)}</ul>}
            {photos.length < FILE_LIMIT && <label className="button water button-line file-button">Tambah foto atau logo<input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={(event) => { const picked = [...(event.currentTarget.files ?? [])], good = picked.filter((file) => IMAGE.test(file.type) && file.size <= FILE_BYTES); setPhotos([...photos, ...good].slice(0, FILE_LIMIT)); if (good.length < picked.length) setSending({ state: 'failed', message: 'Ada foto yang lebih dari 5 MB atau jenisnya belum bisa dipakai. Kirim lewat WhatsApp saja.' }); event.currentTarget.value = ''; }} /></label>}
          </div>
        </>}
        <label>Nomor WhatsApp<input {...field('wa')} type="tel" inputMode="tel" maxLength={24} placeholder="0812 3456 7890" autoComplete="tel" /></label>
        <label>Email<input {...field('email')} type="email" maxLength={200} autoComplete="email" /></label>
        <div className="trap" aria-hidden="true"><label htmlFor="situs">Jangan isi kolom ini</label><input id="situs" name="situs" tabIndex={-1} autoComplete="off" /></div>
        <label className="demo-tick"><input type="checkbox" checked={show} onChange={(event) => setShow(event.target.checked)} /><span>Boleh dipajang di Ruang Digital dengan nama usahaku</span></label>
        {sending.state === 'failed' && <p className="field-error" role="alert">{sending.message}</p>}
        {robot.box}
        <button type="submit" className="button water button-dark" disabled={sending.state === 'busy'}>{sending.state === 'busy' ? sending.words : custom ? 'Minta demo khusus' : 'Buat demoku'}</button>
        <p className="form-note">{`Gratis, paling banyak ${DEMO_LIMIT} demo per orang dalam sebulan. Tautannya aktif ${DEMO_MONTHS} bulan.`} <a href="/privasi">Baca soal privasi</a></p>
      </div>
      <div className="demo-show" ref={side} style={{ '--shrink': shrink } as CSSProperties}>
        {model ? <div className={phone ? 'model-window is-phone' : 'model-window'}>
          <div className="model-bar">
            <p><span>{model.name}</span> <span className="model-code">{model.code}</span></p>
            <div role="group" aria-label="Ukuran layar">
              <button type="button" aria-pressed={!phone} aria-label="Tampilan komputer" title="Komputer" onClick={() => setPhone(false)}><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M9 20h6M12 16v4" /></svg></button>
              <button type="button" aria-pressed={phone} aria-label="Tampilan HP" title="HP" onClick={() => setPhone(true)}><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="7" y="2.500" width="10" height="19" rx="2.500" /><path d="M11 18h2" /></svg></button>
            </div>
          </div>
          <div className="demo-fit"><DemoStage key={model.code} code={model.code} values={seen} label="Contoh website dengan nama usahamu" /></div>
        </div> : <div className="demo-ours"><p>Modelnya kami pilihkan dari ceritamu.</p><a href={whatsappLink('Halo Ruang Digital, saya mau minta demo website khusus.')} target="_blank" rel="noopener noreferrer" className="button water button-line">Cerita lewat WhatsApp</a></div>}
      </div>
    </form>
  );
}
