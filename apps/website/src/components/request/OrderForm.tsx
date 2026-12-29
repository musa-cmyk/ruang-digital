'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Hint } from '@/components/layout/Hint';
import { ANSWER_LIMIT, BRIEF_SERVICES, FILE_BYTES, FILE_LIMIT, FILE_TYPES, findModel, FIXED_PRICES, modelsFor, priceBook, questionsFor, rupiah, safeFileName, shownFileName, STARTING_PRICES, TERMS, TERMS_VERSION, type FilesBy, type Question } from '@ruang-digital/business';
import type { LivePrice } from '@/lib/prices';
import { rememberOrder } from '@/components/order/saved';
import type { SavedForm } from '@/lib/order-form';
import { whatsappLink } from '@/lib/site';
import { takeStart } from './start';

type Answers = Record<string, string>;
interface Draft { service: string; answers: Answers; filesBy: FilesBy; step: number }
type Sent = { kind: 'idle' | 'sending' | 'done' } | { kind: 'failed'; message: string };
type Upload = { name: string; state: 'busy' } | { name: string; state: 'failed'; message: string };

const STEPS = ['Jenis dan model', 'Kebutuhanmu', 'Contoh dan berkas', 'Waktu dan anggaran', 'Periksa dan kirim'];
const WITH_MATERIALS = ['examples', 'materials'];
const LAST_ONES = ['deadline', 'budget'];
const ENDINGS = Object.keys(FILE_TYPES).map((ending) => `.${ending}`).join(',');
const pause = (time: number) => new Promise((resolve) => setTimeout(resolve, time));

async function send(path: string, body: object, tries: number): Promise<{ ok: boolean; status: number; body: Record<string, string> }> {
  for (let turn = 1; ; turn += 1) {
    const response = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
    if (response && (response.status < 500 || turn >= tries)) return { ok: response.ok, status: response.status, body: (await response.json().catch(() => ({}))) as Record<string, string> };
    if (turn >= tries) return { ok: false, status: 0, body: { message: 'Koneksi terputus. Jawabanmu masih tersimpan di sini.' } };
    await pause(1200);
  }
}

export function OrderForm({ token, saved, prices }: { token: string; saved: SavedForm; prices: LivePrice[] }) {
  const priceOf = priceBook(prices);
  const key = `rd-formulir-${token.slice(0, 16)}`;
  const [service, setService] = useState(saved.service && saved.service in BRIEF_SERVICES ? saved.service : 'lainnya');
  const [answers, setAnswers] = useState<Answers>(saved.answers ?? {});
  const [filesBy, setFilesBy] = useState<FilesBy>(saved.files_by ?? 'none');
  const [files, setFiles] = useState(saved.files);
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [step, setStep] = useState(0);
  const [agreed, setAgreed] = useState(false);
  const [problem, setProblem] = useState('');
  const [sent, setSent] = useState<Sent>({ kind: 'idle' });
  const [ready, setReady] = useState(false);
  const picks = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const set = (name: string, value: string) => { setProblem(''); setAnswers((now) => ({ ...now, [name]: value })); };

  // An unfinished form comes back on the same device, also after the phone was closed.
  useEffect(() => {
    const start = takeStart();
    try {
      const draft = JSON.parse(localStorage.getItem(key) ?? 'null') as Draft | null;
      if (draft?.answers) { setService(draft.service in BRIEF_SERVICES ? draft.service : 'lainnya'); setAnswers(draft.answers); setFilesBy(draft.filesBy); setStep(Math.min(Math.max(0, draft.step), STEPS.length - 1)); }
      else if (start.model || start.story) setAnswers((now) => ({ ...(start.model ? { model: modelText(start.model, '') } : {}), ...(start.story ? { story: start.story } : {}), ...now }));
    } catch { /* starts from what was sent before */ }
    setReady(true);
  }, [key]);
  useEffect(() => { if (ready && sent.kind !== 'done') try { localStorage.setItem(key, JSON.stringify({ service, answers, filesBy, step } satisfies Draft)); } catch { /* only the reminder is lost */ } }, [ready, key, service, answers, filesBy, step, sent.kind]);

  const questions = questionsFor(service).filter((question) => question.ask && question.key !== 'model');
  const needs = questions.filter((question) => !WITH_MATERIALS.includes(question.key) && !LAST_ONES.includes(question.key));
  const pick = (keys: string[]) => questions.filter((question) => keys.includes(question.key));
  const storyMissing = (answers.story ?? '').trim().length < 10;

  function go(next: number) {
    if (next > 0 && storyMissing) { setStep(0); setProblem('Ceritakan kebutuhanmu dulu, minimal satu kalimat.'); requestAnimationFrame(() => document.getElementById('story')?.focus()); return; }
    setProblem('');
    setStep(next);
    requestAnimationFrame(() => { top.current?.focus({ preventScroll: true }); top.current?.scrollIntoView({ block: 'start' }); });
  }

  async function add(list: FileList | null) {
    for (const file of Array.from(list ?? []).slice(0, FILE_LIMIT - files.length)) {
      const say = (upload: Upload | null) => setUploads((now) => [...now.filter((item) => item.name !== file.name), ...(upload ? [upload] : [])]);
      const kind = safeFileName(file.name);
      if (!kind) { say({ name: file.name, state: 'failed', message: 'Jenis berkas ini belum bisa diunggah. Kirim lewat WhatsApp saja.' }); continue; }
      if (file.size > FILE_BYTES) { say({ name: file.name, state: 'failed', message: 'Lebih dari 5 MB. Kirim lewat WhatsApp saja.' }); continue; }
      say({ name: file.name, state: 'busy' });
      const place = await send('/api/formulir/berkas', { token, name: file.name, size: file.size }, 2);
      if (!place.ok) { say({ name: file.name, state: 'failed', message: place.body.message ?? 'Berkas belum bisa diunggah.' }); continue; }
      const put = await fetch(place.body.url!, { method: 'PUT', headers: { 'Content-Type': kind.type }, body: file }).catch(() => null);
      if (!put?.ok) { say({ name: file.name, state: 'failed', message: 'Unggahan terputus. Coba lagi, atau kirim lewat WhatsApp.' }); continue; }
      setFiles((now) => [...now, { path: place.body.path!, size: file.size }]);
      say(null);
    }
  }
  async function remove(path: string) {
    const result = await send('/api/formulir/berkas', { token, remove: path }, 2);
    if (result.ok) setFiles((now) => now.filter((file) => file.path !== path)); else setProblem(result.body.message ?? 'Berkasnya belum terhapus. Coba lagi.');
  }

  async function submit() {
    if (!agreed) { setProblem('Baca harga dan ketentuannya, lalu beri tanda setuju.'); document.getElementById('setuju')?.focus(); return; }
    setProblem('');
    setSent({ kind: 'sending' });
    const result = await send('/api/formulir', { token, service, answers, filesBy: filesBy === 'upload' && files.length === 0 ? 'none' : filesBy, terms: TERMS_VERSION }, 3);
    if (!result.ok) { setSent({ kind: 'failed', message: result.body.message ?? 'Formulir belum bisa terkirim.' }); return; }
    try { localStorage.removeItem(key); } catch { /* nothing to clean */ }
    rememberOrder(token, service === 'lainnya' ? 'Pesananmu' : BRIEF_SERVICES[service]!);
    setSent({ kind: 'done' });
    requestAnimationFrame(() => top.current?.scrollIntoView({ block: 'start' }));
  }

  if (sent.kind === 'done') {
    return (
      <section className="wrap request" ref={top}>
        <div className="form-sent order-form-sent">
          <h1>Formulirmu sudah kami terima</h1>
          <p>Kami baca dulu, lalu menghubungimu lewat WhatsApp untuk membahas rancangan dan harga akhirnya.{filesBy === 'whatsapp' ? ' Berkasnya bisa kamu kirim sekarang.' : ''}</p>
          <div className="actions">
            {filesBy === 'whatsapp' && <a className="button water button-dark" href={whatsappLink('Halo Ruang Digital, ini berkas untuk pesanan saya.')} target="_blank" rel="noopener noreferrer">Kirim berkas lewat WhatsApp</a>}
            <Link className={`button water ${filesBy === 'whatsapp' ? 'button-line' : 'button-dark'}`} href={`/pesanan/${token}`}>Pantau pesanan</Link>
          </div>
          <p>Jawabanmu masih bisa diubah lewat tautan yang sama, sampai kami mulai membahasnya.</p>
        </div>
      </section>
    );
  }

  const ask = (question: Question) => (
    <div className="field" key={question.key}>
      <label htmlFor={question.key}>{question.ask}</label>
      {question.key === 'budget' ? <input id={question.key} value={answers[question.key] ?? ''} maxLength={200} placeholder="Contoh: Rp500 ribu sampai Rp1 juta" onChange={(event) => set(question.key, event.target.value)} />
        : <textarea id={question.key} rows={3} maxLength={ANSWER_LIMIT} value={answers[question.key] ?? ''} placeholder={question.hint} onChange={(event) => set(question.key, event.target.value)} />}
    </div>
  );
  const chosen = readModel(answers.model);
  const models = modelsFor(service);
  useEffect(() => { // The list scrolls in its own box, so bring the chosen model into view.
    const box = picks.current; const label = box?.querySelector(':checked')?.closest('label');
    if (!box || !label || !chosen.code) return;
    const at = label.offsetTop - box.offsetTop;
    if (at < box.scrollTop || at + label.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = at - 8;
  }, [chosen.code, service, step]);
  return (
    <section className="wrap request order-form">
      <div className="request-intro">
        <h1>Formulir lengkap</h1>
        <p className="lead">Yang belum tahu boleh dikosongkan, nanti kita bahas. Tulisanmu tersimpan di perangkat ini selama belum dikirim.</p>
        <ol className="form-steps">{STEPS.map((name, index) => <li key={name} className={index < step ? 'is-done' : undefined}><button type="button" aria-current={index === step ? 'step' : undefined} onClick={() => go(index)}>{name}</button></li>)}</ol>
      </div>
      <form className="form" onSubmit={(event) => { event.preventDefault(); if (step < STEPS.length - 1) go(step + 1); else void submit(); }} noValidate>
        <div ref={top} tabIndex={-1} className="form-top"><p>{`Bagian ${step + 1} dari ${STEPS.length}`}</p><h2>{STEPS[step]}</h2></div>

        {step === 0 && <>
          <fieldset className="service-picks">
            <legend>Apa yang mau dibuat?</legend>
            {Object.entries(BRIEF_SERVICES).map(([id, label]) => <label key={id}><input type="radio" name="service" checked={service === id} onChange={() => { setService(id); if (chosen.code && !modelsFor(id).some((model) => model.code === chosen.code)) set('model', ''); }} /><span>{label}</span></label>)}
          </fieldset>
          {models.length > 0 && <fieldset className="model-picks">
            <legend><span className="hinted">Ada model yang mendekati?<Hint>Model ini contoh untuk acuan. Nama, warna, dan isinya nanti mengikuti usahamu.</Hint></span></legend>
            <p className="form-note"><a href="/model" target="_blank" rel="noopener">Coba modelnya</a></p>
            <div ref={picks}>
              {models.map((model) => <label key={model.code}><input type="radio" name="model" checked={chosen.code === model.code} onChange={() => set('model', modelText(model.code, chosen.note))} /><img src={`/contoh/model-${model.code.toLowerCase()}.webp`} alt="" width={640} height={400} loading="lazy" decoding="async" /><span><strong>{model.code}</strong>{model.name}</span></label>)}
              <label className="no-model"><input type="radio" name="model" checked={!chosen.code} onChange={() => set('model', '')} /><span>Tanpa model, mulai dari ceritaku</span></label>
            </div>
          </fieldset>}
          {chosen.code && <div className="field"><label htmlFor="model-note">{`Apa yang mau diubah dari ${chosen.code}?`}</label><input id="model-note" value={chosen.note} maxLength={600} placeholder="Contoh: warnanya biru, tanpa area antar" onChange={(event) => set('model', modelText(chosen.code!, event.target.value))} /></div>}
          <div className="field"><label htmlFor="story">Ceritakan kebutuhanmu</label><textarea id="story" rows={6} maxLength={2800} value={answers.story ?? ''} aria-invalid={problem && storyMissing ? true : undefined} placeholder="Contoh: Saya punya katering rumahan. Pesanan masuk lewat chat dan sering terlewat." onChange={(event) => set('story', event.target.value)} /></div>
        </>}

        {step === 1 && needs.map(ask)}

        {step === 2 && <>
          {pick(WITH_MATERIALS).map(ask)}
          <fieldset className="service-picks">
            <legend>Berkas pendukung, misalnya logo, foto, atau daftar harga</legend>
            {([['upload', 'Unggah di sini'], ['whatsapp', 'Saya kirim lewat WhatsApp'], ['none', 'Belum ada berkas']] as const).map(([id, label]) => <label key={id}><input type="radio" name="berkas" checked={filesBy === id} onChange={() => setFilesBy(id)} /><span>{label}</span></label>)}
          </fieldset>
          {(filesBy === 'upload' || files.length > 0) && <div className="files">
            {files.length > 0 && <ul>{files.map((file) => <li key={file.path}><span translate="no">{shownFileName(file.path)}</span><button type="button" onClick={() => void remove(file.path)} aria-label={`Hapus ${shownFileName(file.path)}`}>Hapus</button></li>)}</ul>}
            {uploads.length > 0 && <ul aria-live="polite">{uploads.map((upload) => <li key={upload.name} className={upload.state === 'failed' ? 'is-failed' : undefined}><span translate="no">{upload.name}</span><span>{upload.state === 'busy' ? 'Mengunggah…' : upload.message}</span></li>)}</ul>}
            {filesBy === 'upload' && files.length < FILE_LIMIT && <label className="button water button-line file-button">Pilih berkas<input type="file" multiple accept={ENDINGS} onChange={(event) => { const list = event.currentTarget.files; void add(list).then(() => undefined); event.currentTarget.value = ''; }} /></label>}
            <div className="hinted"><p className="form-note">Jangan mengunggah KTP, kata sandi, atau data pribadi orang lain.</p><Hint>Paling banyak 5 berkas, masing-masing 5 MB. Foto, PDF, Word, Excel, atau teks.</Hint></div>
          </div>}
        </>}

        {step === 3 && <>
          {pick(LAST_ONES).map(ask)}
          <div className="hinted"><p className="form-note">Kisaran saja, belum harga akhir.</p><Hint>Kisaran ini membantu kami menyesuaikan isinya. Harga akhirnya disepakati lewat WhatsApp dan ditulis di penawaran.</Hint></div>
        </>}

        {step === 4 && <>
          <dl className="form-review">
            <div><dt>Jenis</dt><dd>{BRIEF_SERVICES[service]}</dd></div>
            {[{ key: 'model', label: 'Model acuan' }, { key: 'story', label: 'Ceritamu' }, ...questions].map(({ key: name, label }) => answers[name]?.trim() && <div key={name}><dt>{label}</dt><dd translate="no">{answers[name]}</dd></div>)}
            <div><dt>Berkas</dt><dd>{files.length > 0 ? `${files.length} berkas sudah diunggah` : filesBy === 'whatsapp' ? 'Dikirim lewat WhatsApp' : 'Belum ada'}</dd></div>
          </dl>
          {questions.some((question) => !answers[question.key]?.trim()) && <p className="form-note">Yang masih kosong akan kita bahas bersama.</p>}
          <section className="form-terms" aria-labelledby="ketentuan">
            <h3 id="ketentuan">Harga dan ketentuan</h3>
            <ul>{[...FIXED_PRICES, ...STARTING_PRICES].map((line, index) => <li key={line.name}><span>{line.name}</span><strong>{`${index >= FIXED_PRICES.length ? 'mulai ' : ''}${rupiah(priceOf(`JASA-${line.art.toUpperCase()}`).price)}`}</strong></li>)}</ul>
            <ul className="form-term-list">{TERMS.map((term) => <li key={term.title}><strong>{term.title}</strong><span>{term.text}</span></li>)}</ul>
          </section>
          <label className="form-agree"><input id="setuju" type="checkbox" checked={agreed} onChange={(event) => { setAgreed(event.target.checked); setProblem(''); }} /><span>Saya sudah membaca dan setuju dengan harga dan ketentuan ini.</span></label>
        </>}

        {problem && <p className="field-error" role="alert">{problem}</p>}
        {sent.kind === 'failed' && <div className="form-failed" role="alert"><p>{sent.message}</p><a className="button water button-lime" href={whatsappLink(`Halo Ruang Digital, formulir saya belum bisa terkirim.\n\n${answers.story ?? ''}`.slice(0, 1800))} target="_blank" rel="noopener noreferrer">Kabari lewat WhatsApp</a></div>}
        <div className="actions">
          {step > 0 && <button type="button" className="button water button-line" onClick={() => go(step - 1)}>Kembali</button>}
          <button type="submit" className="button water button-dark" disabled={sent.kind === 'sending' || uploads.some((upload) => upload.state === 'busy')}>{step < STEPS.length - 1 ? 'Lanjut' : sent.kind === 'sending' ? 'Mengirim…' : saved.sent_at ? 'Kirim perubahan' : 'Kirim formulir'}</button>
        </div>
      </form>
    </section>
  );
}

/** Kept as one readable sentence, because the owner reads it as an answer. */
const NOTE = '. Yang diubah: ';
function modelText(code: string, note: string) { const model = findModel(code); return model ? `${model.code}, ${model.name}${note ? `${NOTE}${note}` : ''}` : ''; }
function readModel(text = ''): { code: string | null; note: string } { const model = findModel(/^[A-Z]-\d+/.exec(text)?.[0]); const at = text.indexOf(NOTE); return { code: model?.code ?? null, note: model && at > 0 ? text.slice(at + NOTE.length) : '' }; }
