'use client';

import { useState, useTransition, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '@ruang-digital/ui/components/button';
import type { CrmResult, RecordKind, WorkRecordRead, WorkRecordValues } from '@ruang-digital/types';
import { useConfirm } from '@/components/crm/useConfirm';
import { MoneyInput } from '@/components/form/MoneyInput';
import { rupiah, shortDate } from '@/lib/finance/format';
import { deleteRecordAction, finishRecordAction, saveRecordAction, tickRecordAction } from '@/lib/records/actions';
import { INCLUDED_REVISIONS, RECORD_KINDS, revisionsUsed, TONE, type KindConfig } from '@/lib/records/kinds';
import type { RecordsPage } from '@/lib/records/service';

const field = 'mt-1 block w-full min-w-0 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring/50';
type Props = RecordsPage & { kind: RecordKind; today: string };
/** What the second date means in the list. */
const UNTIL: Partial<Record<RecordKind, string>> = { REQUEST: 'Janji selesai', PRODUCT: 'Domain berakhir', CONTRACT: 'Berakhir', MAINTENANCE: 'Jadwal berikutnya', INCIDENT: 'Beres', HANDOVER: 'Garansi sampai' };
const SINCE: Partial<Record<RecordKind, string>> = { PRODUCT: 'Dipakai sejak', CONTRACT: 'Mulai', MAINTENANCE: 'Terakhir dikerjakan', DEPLOYMENT: 'Tayang', INCIDENT: 'Mulai', HANDOVER: 'Diserahkan' };

export function RecordsClient({ kind, today, records, clients, projects, products }: Props) {
  const router = useRouter();
  const { ask, dialog } = useConfirm();
  const [pending, start] = useTransition();
  const [editing, setEditing] = useState<{ record?: WorkRecordRead } | null>(null);
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const config = RECORD_KINDS[kind];
  const open = records.filter((row) => !config.status[row.status]?.closed);
  const closed = records.filter((row) => config.status[row.status]?.closed);
  const rows = config.end && kind !== 'INCIDENT' ? [...open].sort((a, b) => (a.end_date ?? '9').localeCompare(b.end_date ?? '9')) : open;

  function run(work: () => Promise<CrmResult<null>>, success: string) {
    setMessage(null);
    start(async () => {
      try {
        const result = await work();
        setMessage({ error: !result.success, text: result.success ? success : result.error.message });
        if (result.success) { setEditing(null); router.refresh(); }
      } catch { setMessage({ error: true, text: 'Koneksi terputus. Muat ulang halaman dan periksa hasilnya sebelum mencoba lagi.' }); }
    });
  }
  async function remove(record: WorkRecordRead) {
    if (await ask({ title: `Hapus "${record.title}"?`, description: 'Catatan ini hilang dan tidak bisa dikembalikan.', confirmLabel: 'Hapus', variant: 'danger' })) run(() => deleteRecordAction(record.id), 'Catatan dihapus.');
  }

  function row(record: WorkRecordRead) {
    const status = config.status[record.status];
    const project = projects.find((item) => item.id === record.project_id);
    const client = clients.find((item) => item.id === record.client_id);
    const product = products.find((item) => item.id === record.product_id);
    const late = !status?.closed && kind !== 'INCIDENT' && kind !== 'HANDOVER' && record.end_date !== null && record.end_date < today;
    const about = [record.category && config.category?.options[record.category], product?.name, project && `${project.name} (${project.clientName})`, !project && client?.name].filter(Boolean).join(', ');
    return (
      <li key={record.id} className="space-y-2 py-4">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <div className="min-w-0 flex-1 basis-56">
            <p className="font-medium text-foreground">{record.title} {kind !== 'DOCUMENT' && status && <span className={`ml-1 inline-block whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium ${TONE[status.tone]}`}>{status.label}</span>}</p>
            {about && <p className="text-muted-foreground">{about}</p>}
            {(record.start_date || record.end_date) && <p className={late ? 'text-danger' : 'text-muted-foreground'}>{[record.start_date && SINCE[kind] && `${SINCE[kind]} ${shortDate(record.start_date)}`, record.end_date && UNTIL[kind] && `${record.start_date && SINCE[kind] ? UNTIL[kind]!.toLowerCase() : UNTIL[kind]} ${shortDate(record.end_date)}`].filter(Boolean).join(', ')}{late && ' (lewat)'}</p>}
            {record.amount !== null && <p className="tabular-nums text-muted-foreground">{rupiah(record.amount)}</p>}
            {record.note && <p className="whitespace-pre-wrap text-muted-foreground">{record.note}</p>}
            {record.link && <a href={record.link} target="_blank" rel="noopener noreferrer" className="inline-flex max-w-full items-center gap-1.5 font-medium text-accent-text hover:underline"><ExternalLink className="size-3.5 shrink-0" aria-hidden="true" /><span className="truncate">{record.link.replace('https://', '')}</span></a>}
          </div>
          <div className="flex flex-wrap items-center gap-1">
            {config.finish && !status?.closed && record.status !== 'DRAFT' && <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => finishRecordAction(record.id), config.finish!.saved)}><Check aria-hidden="true" />{config.finish.label}</Button>}
            <Button size="sm" variant="ghost" disabled={pending} aria-label={`Ubah ${record.title}`} title="Ubah" onClick={() => { setMessage(null); setEditing({ record }); }}><Pencil aria-hidden="true" /></Button>
            <Button size="sm" variant="ghost" className="text-danger" disabled={pending} aria-label={`Hapus ${record.title}`} title="Hapus" onClick={() => remove(record)}><Trash2 aria-hidden="true" /></Button>
          </div>
        </div>
        {record.checklist.length > 0 && !status?.closed && (
          <ul className="grid gap-x-6 gap-y-1 sm:grid-cols-2">{record.checklist.map((item, index) => (
            <li key={index}><label className="flex min-h-8 cursor-pointer items-center gap-2.5 text-foreground"><input type="checkbox" checked={item.done} disabled={pending} onChange={(event) => { const done = event.target.checked; run(() => tickRecordAction(record.id, index, done), 'Daftar periksa tersimpan.'); }} className="size-4 shrink-0 accent-[var(--primary)]" /><span className={item.done ? 'text-muted-foreground line-through' : ''}>{item.text}</span></label></li>
          ))}</ul>
        )}
      </li>
    );
  }

  return (
    <section className="space-y-4">
      {dialog}
      {!editing && <Button onClick={() => { setMessage(null); setEditing({}); }}><Plus aria-hidden="true" />{config.add}</Button>}
      {message && <p role={message.error ? 'alert' : 'status'} className={`rounded-md border p-3 text-sm ${message.error ? 'border-danger/40 text-danger' : 'border-success/40 text-success'}`}>{message.text}</p>}
      {editing && <RecordForm key={editing.record?.id ?? 'new'} kind={kind} config={config} record={editing.record} today={today} clients={clients} projects={projects} products={products} records={records} pending={pending} onCancel={() => setEditing(null)}
        onSave={(input) => run(() => saveRecordAction(kind, editing.record?.id ?? null, input), 'Tersimpan.')} />}
      <div className="rounded-lg border border-border bg-surface px-4 text-sm sm:px-5">
        {rows.length === 0 ? <p className="py-5 text-muted-foreground">{records.length === 0 ? config.empty : 'Tidak ada yang berjalan.'}</p> : <ul className="divide-y divide-border/70">{rows.map(row)}</ul>}
      </div>
      {closed.length > 0 && (
        <details className="rounded-lg border border-border bg-surface px-4 text-sm sm:px-5">
          <summary className="cursor-pointer py-3 font-semibold text-foreground">{config.closedTitle} ({closed.length})</summary>
          <ul className="divide-y divide-border/70 border-t border-border/70">{closed.map(row)}</ul>
        </details>
      )}
    </section>
  );
}

interface FormProps extends Omit<Props, 'kind'> { kind: RecordKind; config: KindConfig; record?: WorkRecordRead; pending: boolean; onSave: (input: WorkRecordValues) => void; onCancel: () => void }

function RecordForm({ kind, config, record, today, clients, projects, products, records, pending, onSave, onCancel }: FormProps) {
  const [category, setCategory] = useState(record?.category ?? Object.keys(config.category?.options ?? {})[0] ?? '');
  const [project, setProject] = useState(record?.project_id ?? '');
  const [checklist, setChecklist] = useState(() => record?.checklist ?? (config.checklist ?? []).map((text) => ({ text, done: false })));
  const need = (name: 'start' | 'end' | 'link' | 'project') => config.required?.includes(name) ?? false;
  const used = kind === 'REQUEST' && category === 'REVISION' && project ? revisionsUsed(records.filter((row) => row.id !== record?.id), project) : null;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const value = (name: string) => String(data.get(name) ?? '').trim() || null;
    onSave({
      title: value('title') ?? '', status: value('status') ?? record?.status ?? Object.keys(config.status)[0]!, category: category || null, client_id: value('client'), project_id: project || null, product_id: value('product'),
      amount: value('amount') === null ? null : Number(value('amount')), start_date: config.start ? value('start') : record?.start_date ?? null, end_date: value('end'), link: value('link'), note: value('note'), checklist: checklist.filter((item) => item.text.trim()),
    });
  }
  const label = (text: string, control: React.ReactNode, wide = false) => <label className={`text-sm text-muted-foreground ${wide ? 'sm:col-span-2' : ''}`}>{text}{control}</label>;
  const options = (rows: Array<{ id: string; name: string }>) => rows.map((row) => <option key={row.id} value={row.id}>{row.name}</option>);

  if (need('project') && projects.length === 0) return (
    <div className="space-y-3 rounded-lg border border-border bg-surface p-4 text-sm sm:p-5"><p className="text-foreground">Menu ini selalu untuk sebuah proyek, dan belum ada proyek.</p><div className="flex gap-2"><Button asChild><Link href="/projects/new">Buat proyek</Link></Button><Button variant="outline" onClick={onCancel}>Batal</Button></div></div>
  );
  return (
    <form onSubmit={submit} className="grid gap-4 rounded-lg border border-border bg-surface p-4 sm:grid-cols-2 sm:p-5">
      {label(config.name, <input autoFocus name="title" required minLength={2} maxLength={160} placeholder={config.nameHint} defaultValue={record?.title} className={field} />, true)}
      {config.category && label(config.category.label, <select value={category} onChange={(event) => setCategory(event.target.value)} className={field}>{Object.entries(config.category.options).map(([value, text]) => <option key={value} value={value}>{text}</option>)}</select>)}
      {config.project && label(need('project') ? 'Proyek' : 'Proyek (boleh kosong)', <select value={project} required={need('project')} onChange={(event) => setProject(event.target.value)} className={field}><option value="">{need('project') ? 'Pilih proyek' : 'Tidak terkait proyek'}</option>{projects.map((row) => <option key={row.id} value={row.id}>{row.name} ({row.clientName})</option>)}</select>)}
      {config.product && label('Produk (boleh kosong)', <select name="product" defaultValue={record?.product_id ?? ''} className={field}><option value="">Tidak terkait produk</option>{options(products)}</select>)}
      {config.client && label('Klien (boleh kosong)', <select name="client" defaultValue={record?.client_id ?? ''} className={field}><option value="">Tidak terkait klien</option>{options(clients)}</select>)}
      {used !== null && <p className={`text-sm sm:col-span-2 ${used >= INCLUDED_REVISIONS ? 'text-warning' : 'text-muted-foreground'}`}>{used >= INCLUDED_REVISIONS ? `Jatah ${INCLUDED_REVISIONS} revisi di proyek ini sudah habis. Bicarakan dulu dengan klien, revisi berikutnya bisa jadi pekerjaan tambahan.` : `Revisi yang sudah terpakai di proyek ini: ${used} dari ${INCLUDED_REVISIONS}.`}</p>}
      {config.amount && label(config.amount, <MoneyInput name="amount" defaultValue={record?.amount === null || record === undefined ? '' : Number(record.amount)} className={field} />)}
      {config.start && label(config.start, <input name="start" type="date" required={need('start')} defaultValue={record ? record.start_date ?? '' : config.startsToday ? today : ''} className={field} />)}
      {config.end && label(config.end, <input name="end" type="date" required={need('end') && record?.status !== 'STOPPED'} defaultValue={record?.end_date ?? ''} className={field} />)}
      {Object.keys(config.status).length > 1 && label('Status', <select name="status" defaultValue={record?.status} className={field}>{Object.entries(config.status).map(([value, option]) => <option key={value} value={value}>{option.label}</option>)}</select>)}
      {config.link && label(config.link, <input name="link" type="url" required={need('link')} maxLength={500} pattern="https://\S+" placeholder="https://" defaultValue={record?.link ?? ''} className={field} />, true)}
      {config.checklist && (
        <fieldset className="space-y-2 sm:col-span-2"><legend className="text-sm text-muted-foreground">Daftar periksa</legend>
          {checklist.map((item, index) => <div key={index} className="flex items-center gap-2"><input value={item.text} maxLength={200} aria-label={`Daftar periksa ${index + 1}`} onChange={(event) => setChecklist(checklist.map((old, position) => (position === index ? { ...old, text: event.target.value } : old)))} className={`${field} mt-0`} /><Button type="button" size="sm" variant="ghost" className="text-danger" aria-label={`Hapus daftar periksa ${index + 1}`} title="Hapus" onClick={() => setChecklist(checklist.filter((_, position) => position !== index))}><Trash2 aria-hidden="true" /></Button></div>)}
          {checklist.length < 30 && <Button type="button" size="sm" variant="outline" onClick={() => setChecklist([...checklist, { text: '', done: false }])}><Plus aria-hidden="true" />Tambah baris</Button>}
        </fieldset>
      )}
      {label(config.note, <textarea name="note" rows={3} maxLength={4000} defaultValue={record?.note ?? ''} className={field} />, true)}
      <p className="text-sm text-muted-foreground sm:col-span-2">Jangan simpan kata sandi di sini.</p>
      <div className="flex gap-2 sm:col-span-2"><Button type="submit" disabled={pending}>{pending ? 'Menyimpan...' : 'Simpan'}</Button><Button type="button" variant="outline" disabled={pending} onClick={onCancel}>Batal</Button></div>
    </form>
  );
}
