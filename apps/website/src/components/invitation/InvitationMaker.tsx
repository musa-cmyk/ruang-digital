'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { CLOSING, emptyEvent, emptyInvitation, firstEvent, INVITATION_LIMITS, INVITATION_MODELS, INVITATION_PLANS, isInvitationModel, longDate, OPENINGS, planOf, readInvitation, rupiah, SAMPLE_INVITATION, ZONES, type InvitationData, type InvitationEvent, type InvitationModel, type InvitationPlan, type InvitationZone } from '@ruang-digital/business';
import { Hint } from '@/components/layout/Hint';
import { InvitationView } from './InvitationView';
import './maker.css';
import { rememberInvitation, SavedInvitations } from './saved';

const DRAFT = 'rd-undangan-draf';
const L = INVITATION_LIMITS;
interface Draft { plan: InvitationPlan; model: InvitationModel; data: InvitationData }
export interface Editing { token: string; plan: InvitationPlan | null; wanted: InvitationPlan; model: string; data: InvitationData }

/** Empty fields borrow the example, so the small phone never looks broken. */
function filled(data: InvitationData): InvitationData {
  const sample = SAMPLE_INVITATION;
  const events = data.events.map((event, index) => { const from = sample.events[Math.min(index, 1)]!; return { ...event, name: event.name || from.name, date: event.date || from.date, start: event.start || from.start, place: event.place || from.place, address: event.address || (event.place ? '' : from.address) }; });
  return { ...data, nick1: data.nick1 || sample.nick1, nick2: data.nick2 || sample.nick2, full1: data.full1 || (data.nick1 ? '' : sample.full1), full2: data.full2 || (data.nick2 ? '' : sample.full2), parents1: data.parents1 || (data.nick1 ? '' : sample.parents1), parents2: data.parents2 || (data.nick2 ? '' : sample.parents2), events };
}

export function InvitationMaker({ editing }: { editing?: Editing }) {
  const router = useRouter();
  const [plan, setPlan] = useState<InvitationPlan>(editing?.wanted ?? 'FREE');
  const [model, setModel] = useState<InvitationModel>(editing && isInvitationModel(editing.model) ? editing.model : 'lengkung');
  const [data, setData] = useState<InvitationData>(editing?.data ?? emptyInvitation());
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
        if (draft?.data?.events?.length) { setData({ ...emptyInvitation(), ...draft.data }); if (isInvitationModel(draft.model)) setModel(draft.model); if (planOf(draft.plan)?.open) setPlan(draft.plan); }
      } catch { /* starts empty */ }
      const wanted = new URLSearchParams(window.location.search).get('model');
      if (isInvitationModel(wanted)) pickModel(wanted);
    }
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
  function pickModel(id: InvitationModel) { setModel(id); setState('idle'); if (!INVITATION_MODELS.find((item) => item.id === id)!.free) setPlan((now) => (now === 'FREE' ? 'BASIC' : now)); }
  function pickPlan(id: InvitationPlan) { setPlan(id); setState('idle'); if (id === 'FREE' && !INVITATION_MODELS.find((item) => item.id === model)!.free) setModel('lengkung'); }

  const shown = useMemo(() => filled(data), [data]);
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
    const read = readInvitation(data);
    if (!read.valid) { fail(read.field, read.message); return; }
    setProblem(null);
    setState('sending');
    submission.current ||= crypto.randomUUID();
    const body = JSON.stringify({ token: editing?.token ?? null, submission: submission.current, plan, model, data: read.value });
    let answer: { token?: string; slug?: string; field?: string; message?: string } = { message: 'Koneksi terputus. Isianmu masih ada di sini, coba lagi.' };
    let done = false;
    for (let turn = 0; turn < 3 && !done; turn += 1) {
      const response = await fetch('/api/undangan', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body }).catch(() => null);
      if (response) answer = (await response.json().catch(() => ({ message: 'Undangan belum tersimpan. Coba lagi sebentar.' }))) as typeof answer;
      if (response && response.status < 500) { done = true; if (!response.ok) { fail(answer.field, answer.message ?? 'Undangan belum tersimpan.'); return; } } else await new Promise((resolve) => setTimeout(resolve, 1200));
    }
    if (!done || !answer.token) { fail(undefined, answer.message ?? 'Undangan belum tersimpan.'); return; }
    rememberInvitation(answer.token, `${read.value.nick1} & ${read.value.nick2}`);
    if (editing) { setState('saved'); router.refresh(); return; }
    setState('saved');
    try { localStorage.removeItem(DRAFT); } catch { /* nothing to clean */ }
    router.push(`/undangan/ubah/${answer.token}`);
  }

  const error = (field: string) => (problem?.field === field ? <p className="field-error" id={`${field}-salah`}>{problem.message}</p> : null);
  const bad = (field: string) => (problem?.field === field ? { 'aria-invalid': true, 'aria-describedby': `${field}-salah` } : {});
  const line = (field: 'nick1' | 'nick2' | 'full1' | 'full2' | 'parents1' | 'parents2', label: string, limit: number, example: string) => (
    <div className="field"><label htmlFor={field}>{label}</label><input id={field} value={data[field]} maxLength={limit} placeholder={example} autoComplete="off" onChange={(event) => change({ [field]: event.target.value })} {...bad(field)} />{error(field)}</div>
  );

  return (
    <section className="wrap maker">
      <form className="form maker-form" onSubmit={submit} noValidate>
        {!editing && <div><h1>Buat undangan</h1><SavedInvitations /></div>}

        <fieldset className="maker-plans">
          <legend>Paket</legend>
          <div>{INVITATION_PLANS.filter((item) => item.open && !(paid && item.id === 'FREE')).map((item) => (
            <label key={item.id}><input type="radio" name="paket" checked={plan === item.id} onChange={() => pickPlan(item.id as InvitationPlan)} />
              <span><strong>{item.name}</strong><b>{item.price ? rupiah(item.price) : 'Rp0'}</b><small>{`Tayang ${item.life}`}</small></span></label>))}</div>
          <ul className="maker-gets">{chosen.gets.map((line) => <li key={line}>{line}</li>)}</ul>
        </fieldset>

        <fieldset className="maker-models">
          <legend>Model</legend>
          <div>{INVITATION_MODELS.map((item) => (
            <label key={item.id}><input type="radio" name="model" checked={model === item.id} onChange={() => pickModel(item.id)} />
              <img src={`/contoh/undangan/${item.id}.webp`} alt="" width={360} height={640} decoding="async" /><span><strong>{item.name}</strong><small>{item.free ? 'Gratis' : 'Basic'}</small></span></label>))}</div>
        </fieldset>

        <fieldset className="maker-part"><legend>Mempelai wanita</legend>
          <div className="field-pair">{line('nick1', 'Nama panggilan', L.nick, 'Ayu')}{line('full1', 'Nama lengkap', L.full, 'Ayu Larasati, S.Pd.')}</div>
          {line('parents1', 'Orang tua', L.parents, 'Putri Bapak ... dan Ibu ...')}
        </fieldset>
        <fieldset className="maker-part"><legend>Mempelai pria</legend>
          <div className="field-pair">{line('nick2', 'Nama panggilan', L.nick, 'Bima')}{line('full2', 'Nama lengkap', L.full, 'Bima Prakoso')}</div>
          {line('parents2', 'Orang tua', L.parents, 'Putra Bapak ... dan Ibu ...')}
        </fieldset>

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
        <datalist id="nama-acara"><option value="Akad nikah" /><option value="Pemberkatan" /><option value="Resepsi" /><option value="Ngunduh mantu" /></datalist>
        {data.events.length < L.events && <button type="button" className="button water button-line maker-add" onClick={() => { const last = data.events.at(-1)!; change({ events: [...data.events, { ...emptyEvent('Resepsi'), date: last.date, place: last.place, address: last.address, map: last.map }] }); }}>Tambah acara</button>}

        <fieldset className="maker-part"><legend>Kata-kata</legend>
          <div className="maker-words" role="group" aria-label="Contoh pembuka">{([['islami', 'Pembuka Islami'], ['umum', 'Pembuka umum']] as const).map(([key, name]) => <button key={key} type="button" aria-pressed={data.opening === OPENINGS[key]} onClick={() => change({ opening: OPENINGS[key] })}>{name}</button>)}</div>
          <div className="field"><label htmlFor="opening">Pembuka</label><textarea id="opening" rows={4} value={data.opening} maxLength={L.opening} onChange={(e) => change({ opening: e.target.value })} {...bad('opening')} />{error('opening')}</div>
          <div className="field"><label htmlFor="closing">Penutup</label><textarea id="closing" rows={2} value={data.closing} maxLength={L.closing} placeholder={CLOSING} onChange={(e) => change({ closing: e.target.value })} {...bad('closing')} />{error('closing')}</div>
        </fieldset>

        <div className="maker-send">
          {tooEarly && <p className="maker-warn" role="status">{`Paket ${chosen.name} tayang ${chosen.life}, sedangkan acaramu ${longDate(first.date)}. Buat mendekati harinya${plan === 'FREE' ? ', atau pilih Basic yang tayang 3 bulan' : ''}.`}</p>}
          <p>Nama dan alamat di undangan bisa dibaca siapa saja yang punya tautannya.</p>
          {problem && <p role="alert" className="field-error">{problem.message}</p>}
          <button type="submit" className="button water button-dark" disabled={state === 'sending'}>{state === 'sending' ? 'Menyimpan...' : editing ? 'Simpan perubahan' : plan === 'FREE' ? 'Buat undangan' : 'Buat dan lanjut bayar'}</button>
          {editing && state === 'saved' && <p role="status">Tersimpan. Undangannya sudah berubah.</p>}
        </div>
      </form>

      <div className={`maker-look${looking ? ' is-looking' : ''}`} role={looking ? 'dialog' : undefined} aria-label="Pratinjau undangan">
        <button ref={close} type="button" className="maker-close" onClick={() => setLooking(false)}>Kembali mengisi</button>
        <div className="maker-phone"><InvitationView data={shown} model={model} marked={plan === 'FREE'} preview /></div>
      </div>
      <button ref={look} type="button" className="button button-lime maker-peek" onClick={() => setLooking(true)}>Lihat undangan</button>
    </section>
  );
}
