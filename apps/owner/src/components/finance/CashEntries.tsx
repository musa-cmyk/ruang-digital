'use client';

import { useState, useTransition, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Copy, Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '@ruang-digital/ui/components/button';
import type { CashDirection, CashEntryRead, CrmResult } from '@ruang-digital/types';
import { useConfirm } from '@/components/crm/useConfirm';
import { MoneyInput } from '@/components/form/MoneyInput';
import { deleteCashEntryAction, saveCashEntryAction } from '@/lib/finance/actions';
import { jakartaDate, rupiah, shortDate } from '@/lib/finance/format';
import { IN_CATEGORY, OUT_CATEGORY } from '@/lib/finance/money';
import type { CashEntryInput } from '@/lib/finance/service';

const field = 'mt-1 block w-full min-w-0 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring/50';
type Editing = { entry?: CashEntryRead; copy?: boolean } | null;
const TEXT = {
  OUT: { add: 'Catat pengeluaran', title: 'Daftar pengeluaran', what: 'Untuk apa', hint: 'Contoh: perpanjang domain toko', empty: 'Belum ada pengeluaran. Catat yang pertama, misalnya biaya domain atau langganan aplikasi.', saved: 'Pengeluaran tersimpan.' },
  IN: { add: 'Catat pemasukan lain', title: 'Pemasukan di luar invoice', what: 'Dari mana', hint: 'Contoh: pencairan Lynk.id minggu ini', empty: 'Belum ada. Catat uang yang cair dari Lynk.id atau pemasukan lain yang tidak lewat invoice.', saved: 'Pemasukan tersimpan.' },
} as const;

export function CashEntries({ direction, entries, projects = [] }: { direction: CashDirection; entries: CashEntryRead[]; projects?: Array<{ id: string; name: string }> }) {
  const router = useRouter();
  const { ask, dialog } = useConfirm();
  const [pending, start] = useTransition();
  const [editing, setEditing] = useState<Editing>(null);
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const text = TEXT[direction];
  const categories = direction === 'IN' ? IN_CATEGORY : OUT_CATEGORY;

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
  async function remove(entry: CashEntryRead) {
    if (!(await ask({ title: 'Hapus catatan ini?', description: `${entry.description}, ${rupiah(entry.amount)}. Semua hitungan keuangan ikut berubah.`, confirmLabel: 'Hapus', variant: 'danger' }))) return;
    run(() => deleteCashEntryAction(entry.id), 'Catatan dihapus.');
  }

  return (
    <section className="space-y-4">
      {dialog}
      {!editing && <Button onClick={() => { setMessage(null); setEditing({}); }}><Plus aria-hidden="true" />{text.add}</Button>}
      {message && <p role={message.error ? 'alert' : 'status'} className={`rounded-md border p-3 text-sm ${message.error ? 'border-danger/40 text-danger' : 'border-success/40 text-success'}`}>{message.text}</p>}
      {editing && <EntryForm key={editing.entry?.id ?? 'new'} entry={editing.entry} copy={editing.copy} direction={direction} projects={projects} pending={pending} onCancel={() => setEditing(null)}
        onSave={(input) => run(() => saveCashEntryAction(editing.entry && !editing.copy ? editing.entry.id : null, direction, input), text.saved)} />}
      <div className="rounded-lg border border-border bg-surface p-4 sm:p-5">
        <h2 className="font-semibold text-foreground">{text.title}</h2>
        {entries.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">{text.empty}</p> : (
          <ul className="mt-1 divide-y divide-border/70 text-sm">
            {entries.map((entry) => (
              <li key={entry.id} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 py-3">
                <div className="min-w-0 flex-1 basis-56">
                  <p className="font-medium text-foreground">{entry.description}</p>
                  <p className="text-muted-foreground">{shortDate(entry.entry_date)}, {categories[entry.category] ?? entry.category}</p>
                  {entry.project_id && <p className="text-muted-foreground">Untuk proyek {projects.find((project) => project.id === entry.project_id)?.name ?? '-'}</p>}
                  {entry.note && <p className="whitespace-pre-wrap text-muted-foreground">{entry.note}</p>}
                </div>
                <span className="font-semibold tabular-nums text-foreground">{rupiah(entry.amount)}</span>
                <div className="flex gap-1">
                  <Button size="sm" variant="ghost" disabled={pending} aria-label={`Ubah ${entry.description}`} title="Ubah" onClick={() => setEditing({ entry })}><Pencil aria-hidden="true" /></Button>
                  <Button size="sm" variant="ghost" disabled={pending} aria-label={`Catat lagi ${entry.description}`} title="Catat lagi" onClick={() => setEditing({ entry, copy: true })}><Copy aria-hidden="true" /></Button>
                  <Button size="sm" variant="ghost" className="text-danger" disabled={pending} aria-label={`Hapus ${entry.description}`} title="Hapus" onClick={() => remove(entry)}><Trash2 aria-hidden="true" /></Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function EntryForm({ entry, copy, direction, projects, pending, onSave, onCancel }: { entry?: CashEntryRead; copy?: boolean; direction: CashDirection; projects: Array<{ id: string; name: string }>; pending: boolean; onSave: (input: CashEntryInput) => void; onCancel: () => void }) {
  const text = TEXT[direction];
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const value = (name: string) => String(data.get(name) ?? '').trim();
    onSave({ date: value('date'), description: value('description'), category: value('category'), amount: Number(value('amount')), projectId: value('project') || null, note: value('note') || null });
  }
  return (
    <form onSubmit={submit} className="grid gap-4 rounded-lg border border-border bg-surface p-4 sm:grid-cols-2 sm:p-5">
      <label className="text-sm text-muted-foreground sm:col-span-2">{text.what}<input autoFocus name="description" required minLength={2} maxLength={200} placeholder={text.hint} defaultValue={entry?.description} className={field} /></label>
      <label className="text-sm text-muted-foreground">Jumlah (Rp)<MoneyInput name="amount" required defaultValue={entry ? Number(entry.amount) : ''} className={field} /></label>
      <label className="text-sm text-muted-foreground">Tanggal<input name="date" type="date" required max={jakartaDate()} defaultValue={entry && !copy ? entry.entry_date : jakartaDate()} className={field} /></label>
      <label className="text-sm text-muted-foreground">Jenis<select name="category" defaultValue={entry?.category} className={field}>{Object.entries(direction === 'IN' ? IN_CATEGORY : OUT_CATEGORY).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      {direction === 'OUT' && <label className="text-sm text-muted-foreground">Untuk proyek (boleh kosong)<select name="project" defaultValue={entry?.project_id ?? ''} className={field}><option value="">Umum, bukan proyek tertentu</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label>}
      <label className="text-sm text-muted-foreground sm:col-span-2">Catatan (boleh kosong)<textarea name="note" rows={2} maxLength={500} defaultValue={copy ? '' : entry?.note ?? ''} className={field} /></label>
      <div className="flex gap-2 sm:col-span-2"><Button type="submit" disabled={pending}>{pending ? 'Menyimpan...' : 'Simpan'}</Button><Button type="button" variant="outline" disabled={pending} onClick={onCancel}>Batal</Button></div>
    </form>
  );
}
