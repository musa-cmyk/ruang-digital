'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { currentModel, emptyEvent, emptyInvitation, firstEvent, freeModel, honored, INVITATION_KINDS, INVITATION_LIMITS, INVITATION_PLANS, INVITATION_STYLES, isInvitationModel, isMadeKind, KIND_WORDS, kindOfModel, longDate, LOOKS, modelLook, modelOf, modelsOf, photoName, placesFor, planOf, priceBook, readInvitation, rupiah, sampleOf, ZONES, type InvitationData, type InvitationEvent, type InvitationModel, type InvitationPlan, type InvitationStyle, type InvitationZone, type Look, type MadeKind, type PhotoPlace } from '@ruang-digital/business';
import { Was } from '@/components/price/Was';
import type { LivePrice } from '@/lib/prices';
import { Hint } from '@/components/layout/Hint';
import { useRobot } from '@/components/robot/useRobot';
import { facelessPortrait } from './faceless';
import { isPaper, PaperFace } from './PaperScenes';
import { InvitationView, type Photos } from './InvitationView';
import { KindPicture } from './KindPicture';
import { shrink } from './shrink';
import './maker.css';
import { rememberInvitation, SavedInvitations } from './saved';

const DRAFT = 'rd-undangan-draf';
const L = INVITATION_LIMITS;
interface Draft { plan: InvitationPlan; model: InvitationModel; data: InvitationData }
export interface Editing { token: string; plan: InvitationPlan | null; wanted: InvitationPlan; model: string; data: InvitationData; photos: PhotoPlace[] }

/** Empty fields borrow the example, so the small phone never looks broken. */
function filled(data: InvitationData, model: InvitationModel): InvitationData {
  const sample = sampleOf(model);
  const events = data.events.map((event, index) => { const from = sample.events[Math.min(index, sample.events.length - 1)]!; return { ...event, name: event.name || from.name, date: event.date || from.date, start: event.start || from.start, place: event.place || from.place, address: event.address || (event.place ? '' : from.address) }; });
  if (kindOfModel(model) !== 'nikah') return { ...data, age: data.age || sample.age, born: data.born || (data.nick1 ? '' : sample.born), nick1: data.nick1 || sample.nick1, nick2: '', full1: data.full1 || (data.nick1 ? '' : sample.full1), parents1: data.parents1 || (data.nick1 ? '' : sample.parents1), events };
  return { ...data, nick1: data.nick1 || sample.nick1, nick2: data.nick2 || sample.nick2, full1: data.full1 || (data.nick1 ? '' : sample.full1), full2: data.full2 || (data.nick2 ? '' : sample.full2), parents1: data.parents1 || (data.nick1 ? '' : sample.parents1), parents2: data.parents2 || (data.nick2 ? '' : sample.parents2), events };
}

export function InvitationMaker({ editing, prices }: { editing?: Editing; prices: LivePrice[] }) {
  const priceOf = priceBook(prices);
  const router = useRouter();
  // A change through the secret edit link needs no check.
  const robot = useRobot(!editing);
  const [plan, setPlan] = useState<InvitationPlan>(editing?.wanted ?? 'FREE');
  const [model, setModel] = useState<InvitationModel>(editing ? currentModel(editing.model) : 'jendela');
  const [data, setData] = useState<InvitationData>({ ...emptyInvitation(), ...editing?.data });
  const kind = kindOfModel(model);
  const words = KIND_WORDS[kind];
  const [style, setStyle] = useState<InvitationStyle>(modelOf(editing ? currentModel(editing.model) : 'jendela').style);
  const [photos, setPhotos] = useState<Photos>({});
  const [busy, setBusy] = useState<PhotoPlace | null>(null);
  /** Chosen here and not saved yet; null means the saved one has to go. */
  const pending = useRef<Partial<Record<PhotoPlace, string | null>>>({});
  const looked = useRef(Boolean(editing));
  const [ready, setReady] = useState(false);
  const [looking, setLooking] = useState(false);
  const [state, setState] = useState<'idle' | 'sending' | 'saved'>('idle');
  const [problem, setProblem] = useState<{ field?: string; message: string } | null>(null);
  const submission = useRef('');
  const look = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);

  // A new invitation continues where it was left on this device. A link from the shelf brings its model along.
  useEffect(() => {
    if (!editing) {
      try {
        const draft = JSON.parse(localStorage.getItem(DRAFT) ?? 'null') as Draft | null;
        if (draft?.data?.events?.length) { setData({ ...emptyInvitation(), ...draft.data }); looked.current = true; if (isInvitationModel(draft.model)) { setModel(draft.model); setStyle(modelOf(draft.model).style); } if (planOf(draft.plan)?.open) setPlan(draft.plan); }
      } catch { /* starts empty */ }
      const asked = new URLSearchParams(window.location.search), wanted = asked.get('model'), occasion = asked.get('acara');
      if (isInvitationModel(wanted)) pickModel(wanted);
      else if (isMadeKind(occasion)) pickKind(occasion);
    }
    // The photos of a saved invitation come through the edit link, so they also show before it is live.
    if (editing) for (const place of editing.photos) void fetch('/api/undangan/foto', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: editing.token, place, read: true }) }).then((response) => response.json()).then(({ image }: { image?: string }) => { if (image) setPhotos((now) => ({ [place]: image, ...now })); }).catch(() => { /* the saved photo stays saved */ });
    setReady(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the page opens
  }, []);
  useEffect(() => { if (ready && !editing && state === 'idle') try { localStorage.setItem(DRAFT, JSON.stringify({ plan, model, data } satisfies Draft)); } catch { /* only the reminder is lost */ } }, [ready, editing, state, plan, model, data]);
  useEffect(() => {
    if (!looking) return;
    const stop = (event: KeyboardEvent) => { if (event.key === 'Escape') setLooking(false); };
    document.documentElement.classList.add('inv-hold');
    close.current?.focus();
    window.addEventListener('keydown', stop);
    const back = look.current;
    return () => { document.documentElement.classList.remove('inv-hold'); window.removeEventListener('keydown', stop); back?.focus(); };
  }, [looking]);

  const change = (part: Partial<InvitationData>) => { setProblem(null); setState('idle'); setData((now) => ({ ...now, ...part })); };
  const changeEvent = (index: number, part: Partial<InvitationEvent>) => change({ events: data.events.map((event, at) => (at === index ? { ...event, ...part } : event)) });
  /** Ready words of one occasion make way for those of the other; words somebody wrote stay. */
  function pickModel(id: InvitationModel) {
    const next = kindOfModel(id), to = KIND_WORDS[next], all = Object.entries(KIND_WORDS).filter(([key]) => key !== next).map(([, item]) => item);
    setData((now) => ({
      ...now,
      opening: all.some((item) => item.openings.some(({ text }) => text === now.opening)) ? to.openings[0]!.text : now.opening,
      closing: all.some((item) => item.closing === now.closing) ? to.closing : now.closing,
      ...(all.some((item) => item.quotes.some(({ text }) => text === now.quote)) ? { quote: '', quoteBy: '' } : {}),
      events: now.events.map((event, index) => (all.some((item) => item.events.includes(event.name)) ? { ...event, name: to.events[Math.min(index, 1)]! } : event)),
    }));
    setModel(id); setStyle(modelOf(id).style); setState('idle');
    if (!looked.current) setData((now) => ({ ...now, look: modelLook(id) }));
    if (!modelOf(id).free) setPlan((now) => (now === 'FREE' ? 'BASIC' : now));
  }
  function pickKind(id: MadeKind) { setProblem(null); pickModel(modelsOf(id).find((item) => item.free && item.style === style)?.id ?? modelsOf(id)[0]!.id); }
  function pickPlan(id: InvitationPlan) { setPlan(id); setState('idle'); if (id === 'FREE') setModel((now) => freeModel(now)); }
  function pickStyle(id: InvitationStyle) { setStyle(id); if (modelOf(model).style !== id) pickModel((modelsOf(kind).find((item) => item.style === id && item.free === (plan === 'FREE')) ?? modelsOf(kind).find((item) => item.style === id)!).id); }
  async function pickPhoto(place: PhotoPlace, file: File | undefined) {
    if (!file) return;
    setBusy(place); setProblem(null); setState('idle');
    const image = await shrink(file, place === 'pair' || place === 'venue' ? 1100 : 800).catch(() => null);
    setBusy(null);
    if (!image) { setProblem({ field: `foto-${place}`, message: 'Foto ini belum bisa dibaca. Coba foto lain, atau tangkapan layarnya.' }); return; }
    pending.current[place] = image.slice(image.indexOf(',') + 1);
    setPhotos((now) => ({ ...now, [place]: image }));
  }
  function dropPhoto(place: PhotoPlace) { pending.current[place] = null; setPhotos(({ [place]: _gone, ...rest }) => rest); setState('idle'); }
  /** One photo per message, after the words are safe. */
  async function sendPhotos(token: string): Promise<boolean> {
    const allowed = placesFor(plan);
    let fine = true;
    for (const [place, image] of Object.entries(pending.current) as Array<[PhotoPlace, string | null]>) {
      if (image && !allowed.includes(place)) continue;
      const response = await fetch('/api/undangan/foto', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, place, image }) }).catch(() => null);
      if (response?.ok) delete pending.current[place]; else fine = false;
    }
    return fine;
  }

  const shown = useMemo(() => filled(data, model), [data, model]);
  const chosen = planOf(plan)!;
  const paid = editing?.plan && editing.plan !== 'FREE';
  const first = firstEvent(data);
  const [today, setToday] = useState(0);
  useEffect(() => setToday(Date.now()), []);
  const tooEarly = today > 0 && !paid && first && Date.parse(`${first.date}T23:59:00+07:00`) > today + chosen.days * 86_400_000;

  function fail(field: string | undefined, message: string) {
    setState('idle');
    setProblem({ field, message });
    requestAnimationFrame(() => (field ? document.getElementById(field) : null)?.focus());
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (state === 'sending') return;
    const read = readInvitation(data, kind);
    if (!read.valid) { fail(read.field, read.message); return; }
    setProblem(null);
    setState('sending');
    submission.current ||= crypto.randomUUID();
    const body = { token: editing?.token ?? null, submission: submission.current, plan, model, data: read.value };
    let answer: { token?: string; slug?: string; field?: string; message?: string } = { message: 'Koneksi terputus. Isianmu masih ada di sini, coba lagi.' };
    let done = false;
    for (let turn = 0; turn < 3 && !done; turn += 1) {
      const response = await robot.send('/api/undangan', body).catch(() => null);
      if (response) answer = (await response.json().catch(() => ({ message: 'Undangan belum tersimpan. Coba lagi sebentar.' }))) as typeof answer;
      if (response && response.status < 500) { done = true; if (!response.ok) { fail(answer.field, answer.message ?? 'Undangan belum tersimpan.'); return; } } else await new Promise((resolve) => setTimeout(resolve, 1200));
    }
    if (!done || !answer.token) { fail(undefined, answer.message ?? 'Undangan belum tersimpan.'); return; }
    rememberInvitation(answer.token, honored(read.value));
    const complete = await sendPhotos(answer.token);
    if (editing) { if (!complete) { fail(undefined, 'Tulisannya tersimpan, tetapi ada foto yang belum terkirim. Tekan simpan sekali lagi.'); router.refresh(); return; } setState('saved'); router.refresh(); return; }
    setState('saved');
    try { localStorage.removeItem(DRAFT); } catch { /* nothing to clean */ }
    router.push(`/undangan/ubah/${answer.token}${complete ? '' : '?foto=ulang'}`);
  }

  const error = (field: string) => (problem?.field === field ? <p className="field-error" id={`${field}-salah`}>{problem.message}</p> : null);
  const bad = (field: string) => (problem?.field === field ? { 'aria-invalid': true, 'aria-describedby': `${field}-salah` } : {});
  const line = (field: 'age' | 'nick1' | 'nick2' | 'full1' | 'full2' | 'parents1' | 'parents2', label: string, limit: number, example: string) => (
    <div className="field"><label htmlFor={field}>{label}</label><input id={field} value={data[field]} maxLength={limit} inputMode={field === 'age' ? 'numeric' : undefined} placeholder={example} autoComplete="off" onChange={(event) => change({ [field]: event.target.value })} {...bad(field)} />{error(field)}</div>
  );

  return (
    <section className="wrap maker">
      <form className="form maker-form" onSubmit={submit} noValidate>
        {!editing && <div><h1>Buat undangan</h1><SavedInvitations /></div>}

        {!editing && <fieldset className="maker-kinds">
          <legend>Acara</legend>
          <div>{INVITATION_KINDS.filter((item) => item.open).map((item) => <label key={item.id}><input type="radio" name="acara" checked={kind === item.id} onChange={() => pickKind(item.id as MadeKind)} /><span><KindPicture kind={item.id} />{item.name}</span></label>)}</div>
        </fieldset>}

        <fieldset className="maker-plans">
          <legend>Paket</legend>
          <div>{INVITATION_PLANS.filter((item) => item.open && !(paid && item.id === 'FREE')).map((item) => (
            <label key={item.id}><input type="radio" name="paket" checked={plan === item.id} onChange={() => pickPlan(item.id as InvitationPlan)} />
              <span><strong>{item.name}</strong><b>{item.price ? <><Was price={priceOf(`UNDANGAN-${item.id}`)} />{rupiah(priceOf(`UNDANGAN-${item.id}`).price)}</> : 'Rp0'}</b><small>{`Tayang ${item.life}`}</small></span></label>))}</div>
          <ul className="maker-gets">{chosen.gets.map((line) => <li key={line}>{line}</li>)}</ul>
        </fieldset>

        <fieldset className="maker-models">
          <legend>Model</legend>
          <div className="maker-styles" role="group" aria-label="Jenis gambar">{(Object.entries(INVITATION_STYLES) as Array<[InvitationStyle, string]>).map(([id, name]) => <button key={id} type="button" aria-pressed={style === id} onClick={() => pickStyle(id)}><StyleIcon style={id} /><span>{name}</span></button>)}</div>
          <div className="maker-cards">{modelsOf(kind).filter((item) => item.style === style).map((item) => (
            <label key={item.id}><input type="radio" name="model" checked={model === item.id} onChange={() => pickModel(item.id)} />
              <img src={`/kecil/contoh/undangan/${item.id}.webp`} alt="" width={440} height={782} loading="lazy" decoding="async" /><span><strong>{item.name}</strong><small>{item.free ? 'Gratis' : 'Basic'}</small></span></label>))}</div>
        </fieldset>

        {style === 'foto' && <fieldset className="maker-part"><legend>Foto</legend>
          <div className="maker-photos">{placesFor(plan).map((place) => (
            <div key={place}>
              <label className={photos[place] ? 'has-photo' : undefined}><input id={`foto-${place}`} type="file" accept="image/*" disabled={busy !== null} onChange={(event) => { void pickPhoto(place, event.target.files?.[0]); event.target.value = ''; }} {...bad(`foto-${place}`)} />
                {photos[place] ? <img src={photos[place]} alt="" /> : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h3l1.5-2h7L17 7h3v12H4z M12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>}
                <span>{busy === place ? 'Menyiapkan...' : photoName(place, kind)}</span></label>
              {photos[place] && <button type="button" onClick={() => dropPhoto(place)} aria-label={`Hapus ${photoName(place, kind).toLowerCase()}`}>Hapus</button>}
              {error(`foto-${place}`)}
            </div>))}</div>
          <p className="maker-hint">Boleh dikosongkan, nanti diganti gambar yang sesuai. Pakai foto milikmu sendiri.</p>
        </fieldset>}
        {style === 'kartun' && kind === 'nikah' && <fieldset className="maker-part"><legend>Busana tokoh</legend>
          <div className="maker-looks">{(Object.entries(LOOKS) as Array<[Look, string]>).map(([id, name]) => <label key={id}><input type="radio" name="busana" checked={data.look === id} onChange={() => { looked.current = true; change({ look: id }); }} /><span>{isPaper(model) ? <i className="is-kertas"><PaperFace who="one" model={model} look={id} /><PaperFace who="two" model={model} look={id} /></i> : <i dangerouslySetInnerHTML={{ __html: (['one', 'two'] as const).map((who) => facelessPortrait(who, id)).join('') }} aria-hidden="true" />}{name}</span></label>)}</div>
        </fieldset>}

        {kind === 'ulang-tahun' ? <fieldset className="maker-part"><legend>Yang berulang tahun</legend>
          <div className="field-pair">{line('nick1', 'Nama panggilan', L.nick, 'Dara')}{line('age', 'Usia (angka)', 3, '6')}</div>
          {line('full1', 'Nama lengkap (boleh kosong)', L.full, 'Dara Anindita')}
          {line('parents1', 'Orang tua (boleh kosong)', L.parents, 'Putri Bapak ... dan Ibu ...')}
        </fieldset> : kind === 'wisuda' ? <fieldset className="maker-part"><legend>Yang diwisuda</legend>
          <div className="field-pair">{line('nick1', 'Nama panggilan', L.nick, 'Nadia')}{line('full1', 'Nama lengkap dan gelar (boleh kosong)', L.full, 'Nadia Putri, S.Pd.')}</div>
          {line('parents1', 'Program studi dan kampus (boleh kosong)', L.parents, 'Pendidikan Bahasa, Universitas ...')}
        </fieldset> : kind === 'syukuran' ? <fieldset className="maker-part"><legend>Yang mengundang</legend>
          <div className="field-pair">{line('nick1', 'Nama di sampul', L.nick, 'Keluarga Hasan')}{line('full1', 'Nama lengkap (boleh kosong)', L.full, 'Keluarga Bapak Hasan')}</div>
          {line('parents1', 'Keterangan (boleh kosong)', L.parents, 'Syukuran menempati rumah baru')}
        </fieldset> : kind === 'pengajian' ? <fieldset className="maker-part"><legend>Pengajian</legend>
          <div className="field-pair">{line('nick1', 'Nama pengajian', L.nick, 'Pengajian Akbar')}{line('full1', 'Pembicara (boleh kosong)', L.full, 'Ustaz ...')}</div>
          {line('parents1', 'Tema (boleh kosong)', L.parents, 'Merawat rukun antar tetangga')}
        </fieldset> : kind !== 'nikah' ? <fieldset className="maker-part"><legend>{kind === 'aqiqah' ? 'Anak yang diaqiqahi' : 'Anak yang dikhitan'}</legend>
          <div className="field-pair">{line('nick1', 'Nama panggilan', L.nick, kind === 'aqiqah' ? 'Aisyah' : 'Fathan')}{line('full1', 'Nama lengkap (boleh kosong)', L.full, kind === 'aqiqah' ? 'Aisyah Humaira' : 'Fathan Akbar')}</div>
          <div className={kind === 'aqiqah' ? 'field-pair' : undefined}>{line('parents1', 'Orang tua (boleh kosong)', L.parents, kind === 'aqiqah' ? 'Putri Bapak ... dan Ibu ...' : 'Putra Bapak ... dan Ibu ...')}
            {kind === 'aqiqah' && <div className="field"><label htmlFor="born">Tanggal lahir (boleh kosong)</label><input id="born" type="date" value={data.born} onChange={(event) => change({ born: event.target.value })} {...bad('born')} />{error('born')}</div>}</div>
        </fieldset> : <>
        <fieldset className="maker-part"><legend>Mempelai wanita</legend>
          <div className="field-pair">{line('nick1', 'Nama panggilan', L.nick, 'Ayu')}{line('full1', 'Nama lengkap', L.full, 'Ayu Larasati, S.Pd.')}</div>
          {line('parents1', 'Orang tua', L.parents, 'Putri Bapak ... dan Ibu ...')}
        </fieldset>
        <fieldset className="maker-part"><legend>Mempelai pria</legend>
          <div className="field-pair">{line('nick2', 'Nama panggilan', L.nick, 'Bima')}{line('full2', 'Nama lengkap', L.full, 'Bima Prakoso')}</div>
          {line('parents2', 'Orang tua', L.parents, 'Putra Bapak ... dan Ibu ...')}
        </fieldset></>}

        {data.events.map((event, index) => {
          const id = (key: string) => `events.${index}.${key}`;
          return (
            <fieldset className="maker-part" key={index}><legend>{index === 0 ? 'Acara pertama' : index === 1 ? 'Acara kedua' : 'Acara ketiga'}</legend>
              <div className="field-pair">
                <div className="field"><label htmlFor={id('name')}>Nama acara</label><input id={id('name')} value={event.name} maxLength={L.event} list="nama-acara" autoComplete="off" onChange={(e) => changeEvent(index, { name: e.target.value })} {...bad(id('name'))} />{error(id('name'))}</div>
                <div className="field"><label htmlFor={id('date')}>Tanggal</label><input id={id('date')} type="date" value={event.date} onChange={(e) => changeEvent(index, { date: e.target.value })} {...bad(id('date'))} />{error(id('date'))}</div>
              </div>
              <div className="field-pair maker-times">
                <div className="field"><label htmlFor={id('start')}>Mulai</label><input id={id('start')} type="time" value={event.start} onChange={(e) => changeEvent(index, { start: e.target.value })} {...bad(id('start'))} />{error(id('start'))}</div>
                <div className="field"><label htmlFor={id('end')}>Selesai (boleh kosong)</label><input id={id('end')} type="time" value={event.end} onChange={(e) => changeEvent(index, { end: e.target.value })} {...bad(id('end'))} />{error(id('end'))}</div>
                {index === 0 && <div className="field"><label htmlFor="zone">Zona waktu</label><select id="zone" value={data.zone} onChange={(e) => change({ zone: e.target.value as InvitationZone })}>{Object.keys(ZONES).map((zone) => <option key={zone}>{zone}</option>)}</select></div>}
              </div>
              <div className="field"><label htmlFor={id('place')}>Tempat</label><input id={id('place')} value={event.place} maxLength={L.place} placeholder="Gedung Serbaguna" autoComplete="off" onChange={(e) => changeEvent(index, { place: e.target.value })} {...bad(id('place'))} />{error(id('place'))}</div>
              <div className="field"><label htmlFor={id('address')}>Alamat</label><textarea id={id('address')} rows={2} value={event.address} maxLength={L.address} onChange={(e) => changeEvent(index, { address: e.target.value })} {...bad(id('address'))} />{error(id('address'))}</div>
              <div className="field"><span className="hinted"><label htmlFor={id('map')}>Tautan Google Maps (boleh kosong)</label><Hint>Buka tempatnya di Google Maps, tekan Bagikan, lalu salin tautannya. Kalau kosong, tombol peta mencari dari nama tempat dan alamatnya.</Hint></span><input id={id('map')} type="url" inputMode="url" value={event.map} maxLength={L.map} placeholder="https://maps.app.goo.gl/..." autoComplete="off" onChange={(e) => changeEvent(index, { map: e.target.value })} {...bad(id('map'))} />{error(id('map'))}</div>
              {data.events.length > 1 && <button type="button" className="maker-remove" onClick={() => change({ events: data.events.filter((_, at) => at !== index) })}>Hapus acara ini</button>}
            </fieldset>
          );
        })}
        <datalist id="nama-acara">{words.events.map((name) => <option key={name} value={name} />)}</datalist>
        {data.events.length < L.events && <button type="button" className="button water button-line maker-add" onClick={() => { const last = data.events.at(-1)!; change({ events: [...data.events, { ...emptyEvent(words.events[1]), date: last.date, place: last.place, address: last.address, map: last.map }] }); }}>Tambah acara</button>}

        <fieldset className="maker-part"><legend>Kata-kata</legend>
          <div className="maker-words" role="group" aria-label="Contoh pembuka">{words.openings.map(({ name, text }) => <button key={name} type="button" aria-pressed={data.opening === text} onClick={() => change({ opening: text })}>{name}</button>)}</div>
          <div className="field"><label htmlFor="opening">Pembuka</label><textarea id="opening" rows={4} value={data.opening} maxLength={L.opening} onChange={(e) => change({ opening: e.target.value })} {...bad('opening')} />{error('opening')}</div>
          <div className="field"><label htmlFor="closing">Penutup</label><textarea id="closing" rows={2} value={data.closing} maxLength={L.closing} placeholder={words.closing} onChange={(e) => change({ closing: e.target.value })} {...bad('closing')} />{error('closing')}</div>
        </fieldset>

        <fieldset className="maker-part"><legend>Tambahan <small>(boleh kosong)</small></legend>
          <div className="field"><label htmlFor="rsvp">Nomor WhatsApp untuk konfirmasi hadir</label><input id="rsvp" type="tel" inputMode="tel" value={data.rsvp} maxLength={24} placeholder="0812 3456 7890" autoComplete="off" onChange={(event) => change({ rsvp: event.target.value })} {...bad('rsvp')} />{error('rsvp')}</div>
          <div className="field"><label htmlFor="note">Pesan untuk tamu</label><textarea id="note" rows={2} value={data.note} maxLength={L.note} placeholder="Busana, parkir, atau protokol acara" onChange={(event) => change({ note: event.target.value })} {...bad('note')} />{error('note')}</div>
          <div className="field"><label htmlFor="also">Turut mengundang, satu baris satu nama</label><textarea id="also" rows={3} value={data.also} maxLength={L.also} placeholder={'Keluarga besar Bapak ...\nKeluarga besar Ibu ...'} onChange={(event) => change({ also: event.target.value })} {...bad('also')} />{error('also')}</div>
          <div className="field"><label htmlFor="quote">Ayat atau kutipan</label>
            <div className="maker-words" role="group" aria-label="Contoh kutipan">{words.quotes.map((quote) => <button key={quote.name} type="button" aria-pressed={data.quote === quote.text} onClick={() => change(data.quote === quote.text ? { quote: '', quoteBy: '' } : { quote: quote.text, quoteBy: quote.by })}>{quote.name}</button>)}</div>
            <textarea id="quote" rows={3} value={data.quote} maxLength={L.quote} onChange={(event) => change({ quote: event.target.value })} {...bad('quote')} />{error('quote')}</div>
          {data.quote && <div className="field"><label htmlFor="quoteBy">Sumber kutipan</label><input id="quoteBy" value={data.quoteBy} maxLength={L.quoteBy} autoComplete="off" onChange={(event) => change({ quoteBy: event.target.value })} {...bad('quoteBy')} />{error('quoteBy')}</div>}
        </fieldset>

        <div className="maker-send">
          {tooEarly && <p className="maker-warn" role="status">{`Paket ${chosen.name} tayang ${chosen.life}, sedangkan acaramu ${longDate(first.date)}. Buat mendekati harinya${plan === 'FREE' ? ', atau pilih Basic yang tayang 3 bulan' : ''}.`}</p>}
          <p>Isi undangan, termasuk foto dan nomor WhatsApp, bisa dilihat siapa saja yang punya tautannya.</p>
          {problem && <p role="alert" className="field-error">{problem.message}</p>}
          {robot.box}
          <button type="submit" className="button water button-dark" disabled={state === 'sending' || busy !== null}>{state === 'sending' ? 'Menyimpan...' : editing ? 'Simpan perubahan' : plan === 'FREE' ? 'Buat undangan' : 'Buat dan lanjut bayar'}</button>
          {editing && state === 'saved' && <p role="status">Tersimpan. Undangannya sudah berubah.</p>}
        </div>
      </form>

      <div className={`maker-look${looking ? ' is-looking' : ''}`} role={looking ? 'dialog' : undefined} aria-label="Pratinjau undangan">
        <button ref={close} type="button" className="maker-close" onClick={() => setLooking(false)}>Kembali mengisi</button>
        <div className="maker-phone"><InvitationView data={shown} model={model} marked={plan === 'FREE'} photos={photos} preview /></div>
      </div>
      <button ref={look} type="button" className="button button-lime maker-peek" onClick={() => setLooking(true)}>Lihat undangan</button>
    </section>
  );
}

function StyleIcon({ style }: { style: InvitationStyle }) {
  return (
    <svg viewBox="0 0 32 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
      {style === 'foto' ? <><path d="M3 3h26v18H3z" /><path d="M4 19l8-8 6 6 4-4 6 6" /><circle cx="21" cy="8" r="1.5" /></>
        : style === 'kartun' ? <><circle cx="10" cy="7" r="4" /><circle cx="22" cy="7" r="4" /><path d="M4 22c0-6 3-9 6-9s6 3 6 9c0-6 3-9 6-9s6 3 6 9" /></>
          : <path d="M5 20L11 4h1l6 16M7.5 14h8M22 12c5-2 6 0 6 3v5M28 16c-6-1-7 1-7 2.5S25 21 28 18" />}
    </svg>
  );
}
