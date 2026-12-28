'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Copy, FileText, ListTree, MessageCircle, Trash2 } from 'lucide-react';
import { Button } from '@ruang-digital/ui/components/button';
import type { BriefStatus } from '@ruang-digital/types';
import { useConfirm } from '@/components/crm/useConfirm';
import { ClientFiles } from './ClientFiles';
import { deleteBriefAction, saveBriefAction } from '@/lib/briefs/actions';
import { answered, BRIEF_SERVICES, BRIEF_STATUS, briefCode, claudeText, clientMessage, draftOutline, openQuestions, questionsFor } from '@/lib/briefs/questions';
import type { BriefDetail } from '@/lib/briefs/service';
import { whatsappNumber } from '@/lib/finance/format';

const field = 'mt-1 block w-full min-w-0 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring/50';
const card = 'space-y-4 rounded-lg border border-border bg-surface p-4 sm:p-5';

export function BriefEditor({ brief, person, clients, files }: BriefDetail) {
  const router = useRouter();
  const { ask, dialog } = useConfirm();
  const [pending, start] = useTransition();
  const [title, setTitle] = useState(brief.title);
  const [service, setService] = useState(brief.service);
  const [status, setStatus] = useState<BriefStatus>(brief.status);
  const [clientId, setClientId] = useState(brief.client_id ?? '');
  const [answers, setAnswers] = useState(brief.answers);
  const [outline, setOutline] = useState(brief.outline ?? '');
  const [dirty, setDirty] = useState(false);
  const form = brief.client_form;
  /** What the client wrote where the sheet says something else, so nothing of theirs goes unseen. */
  const theirs = (key: string) => { const said = form?.answers[key]; return said && said !== (answers[key] ?? '').trim() ? <span className="mt-1 block whitespace-pre-wrap break-words rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground"><strong className="text-foreground">Kata klien:</strong> {said}</span> : null; };
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const seen = useRef(brief.updated_at);
  const questions = questionsFor(service);
  const missing = openQuestions(service, answers);
  const asked = questions.filter((question) => question.ask).length;
  const phone = whatsappNumber(person?.phone);
  const edit = <T,>(set: (value: T) => void) => (value: T) => { set(value); setDirty(true); };

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  async function store(next: Partial<{ status: BriefStatus; outline: string }> = {}) {
    try {
      const result = await saveBriefAction(brief.id, { title, service, status, client_id: clientId || null, answers, outline, seen: seen.current, ...next });
      if (!result.success) { setMessage({ error: true, text: result.error.message }); return false; }
      seen.current = result.data.updatedAt;
      setDirty(false);
      router.refresh();
      return true;
    } catch { setMessage({ error: true, text: 'Koneksi terputus. Isian di layar belum tersimpan, coba lagi.' }); return false; }
  }
  const save = () => { setMessage(null); start(async () => { if (await store()) setMessage({ error: false, text: 'Rancangan tersimpan.' }); }); };

  async function outlineFromAnswers() {
    if (outline.trim() && !(await ask({ title: 'Ganti garis besar yang ada?', description: 'Tulisan di kotak garis besar diganti dengan susunan baru dari jawaban di atas.', confirmLabel: 'Ganti', variant: 'warning' }))) return;
    edit(setOutline)(draftOutline({ title, service, answers }));
    setMessage({ error: false, text: 'Garis besar tersusun dari jawabannya. Periksa, lalu simpan.' });
  }
  function giveToClaude() {
    setMessage(null);
    const text = claudeText({ number: brief.number, title, service, answers, outline });
    // Copied first: a browser only allows it straight after the tap.
    const copied = navigator.clipboard.writeText(text).then(() => true, () => false);
    start(async () => {
      const next = status === 'NEW' ? 'DISCUSS' : status;
      const saved = await store({ status: next });
      if (saved) setStatus(next);
      if (!(await copied)) setMessage({ error: true, text: `Tidak bisa menyalin otomatis. Tulis saja ke Claude: bahas rancangan ${briefCode(brief.number)}.` });
      else if (saved) setMessage({ error: false, text: 'Tersalin dan tersimpan. Tempel di obrolan Claude.' });
    });
  }
  async function remove() {
    if (!(await ask({ title: `Hapus ${briefCode(brief.number)}?`, description: 'Semua jawaban, garis besar, dan berkas dari kliennya hilang dan tidak bisa dikembalikan. Pesan dan data kliennya tetap ada.', confirmLabel: 'Hapus', variant: 'danger' }))) return;
    start(async () => {
      const result = await deleteBriefAction(brief.id).catch(() => null);
      if (result?.success) { setDirty(false); router.push('/sales/briefs'); router.refresh(); } else setMessage({ error: true, text: result ? result.error.message : 'Koneksi terputus. Coba lagi.' });
    });
  }

  const quote = clientId ? `/sales/quotations?klien=${clientId}` : brief.lead_id ? `/sales/quotations?calon=${brief.lead_id}` : null;
  return (
    <div className="space-y-6">
      {dialog}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/sales/briefs" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" aria-hidden="true" />Kembali ke rancangan</Link>
        <Button variant="outline" className="text-danger" disabled={pending} onClick={remove}><Trash2 aria-hidden="true" />Hapus</Button>
      </div>
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold text-foreground">{briefCode(brief.number)}, {title || 'Tanpa judul'}</h1>
        <p className="text-sm text-muted-foreground">{person ? <>Dari <Link href={person.href} className="font-semibold text-foreground hover:underline">{person.name}</Link>. </> : null}{asked - missing.length} dari {asked} hal sudah terjawab.</p>
        {form && <p className="text-sm text-success">Diisi klien lewat formulir, {new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Asia/Jakarta' }).format(new Date(form.sent_at))}. Dia sudah menyetujui harga dan ketentuan versi {new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(form.terms))}.</p>}
      </header>

      <section className={card}>
        <h2 className="font-semibold text-foreground">1. Yang diinginkan klien</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm text-muted-foreground sm:col-span-2">Mau dibuatkan apa<input value={title} minLength={2} maxLength={160} onChange={(event) => edit(setTitle)(event.target.value)} className={field} /></label>
          <label className="text-sm text-muted-foreground">Jenis<select value={service} onChange={(event) => edit(setService)(event.target.value)} className={field}>{Object.entries(BRIEF_SERVICES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <label className="text-sm text-muted-foreground">Klien (boleh kosong)<select value={clientId} onChange={(event) => edit(setClientId)(event.target.value)} className={field}><option value="">Belum jadi klien</option>{clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}</select></label>
          <label className="text-sm text-muted-foreground sm:col-span-2">Cerita klien, apa adanya<textarea rows={5} maxLength={8000} value={answers.story ?? ''} placeholder="Tempel pesan dari klien di sini" onChange={(event) => edit(setAnswers)({ ...answers, story: event.target.value })} className={field} />{theirs('story')}</label>
        </div>
      </section>

      <section className={card}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold text-foreground">2. Yang perlu diketahui</h2>
          {missing.length > 0 && phone && <Button variant="outline" asChild><a href={`https://wa.me/${phone}?text=${encodeURIComponent(clientMessage(person?.name ?? '', service, answers))}`} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden="true" />Tanyakan yang kosong ke klien</a></Button>}
          {missing.length > 0 && !phone && <Button variant="outline" onClick={() => navigator.clipboard.writeText(clientMessage(person?.name ?? 'Kak', service, answers)).then(() => setMessage({ error: false, text: 'Pertanyaan disalin. Tempel di WhatsApp klien.' }), () => setMessage({ error: true, text: 'Tidak bisa menyalin otomatis di browser ini.' }))}><Copy aria-hidden="true" />Salin pertanyaan untuk klien</Button>}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {questions.map((question) => <label key={question.key} className="text-sm text-muted-foreground"><span className={answered(answers, question.key) ? '' : 'font-medium text-foreground'}>{question.label}</span><textarea rows={3} maxLength={8000} value={answers[question.key] ?? ''} placeholder={question.hint} onChange={(event) => edit(setAnswers)({ ...answers, [question.key]: event.target.value })} className={field} />{theirs(question.key)}</label>)}
        </div>
      </section>

      <ClientFiles briefId={brief.id} files={files} by={form?.files_by ?? null} />

      <section className={card}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold text-foreground">3. Garis besar</h2>
          <Button variant="outline" disabled={pending} onClick={outlineFromAnswers}><ListTree aria-hidden="true" />Susun dari jawaban</Button>
        </div>
        <textarea rows={14} maxLength={30000} aria-label="Garis besar" value={outline} placeholder="Susun dari jawaban, atau tempel hasil pembahasan dengan Claude" onChange={(event) => edit(setOutline)(event.target.value)} className={field} />
      </section>

      <section className={card}>
        <h2 className="font-semibold text-foreground">4. Bahas dengan Claude</h2>
        <p className="text-sm text-muted-foreground">Di Project Ruang Digital, cukup tulis <strong className="text-foreground">bahas rancangan {briefCode(brief.number)}</strong>. Claude membaca lembar ini sendiri, dan setelah kamu setuju bisa menuliskan hasilnya ke kotak garis besar. Di obrolan lain, salin teksnya. Nomor HP dan email tidak ikut tersalin.</p>
        <Button disabled={pending} onClick={giveToClaude}><Copy aria-hidden="true" />Salin untuk Claude</Button>
      </section>

      <section className={card}>
        <h2 className="font-semibold text-foreground">5. Tawarkan</h2>
        {quote ? <><p className="text-sm text-muted-foreground">Kalau garis besarnya sudah kamu setujui, buat penawarannya. Garis besar bisa ditempel ke bagian lingkup kerja.</p>
          <Button variant="outline" asChild><Link href={quote} onClick={(event) => { if (dirty) { event.preventDefault(); setMessage({ error: true, text: 'Simpan rancangannya dulu.' }); } }}><FileText aria-hidden="true" />Buat penawaran</Link></Button></>
          : <p className="text-sm text-muted-foreground">Penawaran butuh nama. Pilih klien di bagian 1, atau jadikan pesannya calon klien dulu di Pesan masuk.</p>}
      </section>

      <div className="sticky bottom-0 z-10 -mx-1 space-y-2 rounded-lg border border-border bg-surface p-3 shadow-lg">
        {message && <p role={message.error ? 'alert' : 'status'} className={`text-sm ${message.error ? 'text-danger' : 'text-success'}`}>{message.text}</p>}
        <div className="flex items-center gap-3">
          <label className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">Status<select value={status} onChange={(event) => edit(setStatus)(event.target.value as BriefStatus)} className={`${field} mt-0 w-auto`}>{Object.entries(BRIEF_STATUS).map(([value, option]) => <option key={value} value={value}>{option.label}</option>)}</select></label>
          <Button disabled={pending || !dirty} onClick={save}>{pending ? 'Menyimpan...' : dirty ? 'Simpan' : 'Tersimpan'}</Button>
        </div>
      </div>
    </div>
  );
}
