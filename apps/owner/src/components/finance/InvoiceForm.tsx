'use client';

import { useState, useTransition, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@ruang-digital/ui/components/button';
import type { ClientRead, InvoiceItemRead, InvoiceOverview } from '@ruang-digital/types';
import { PracticeCheckbox } from './PracticeMark';
import { markInvoicePracticeAction, saveInvoiceDraftAction } from '@/lib/finance/actions';
import { jakartaDate, rupiah } from '@/lib/finance/format';
import { MoneyInput } from '@/components/form/MoneyInput';

const field = 'mt-1 block w-full min-w-0 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring/50';
interface Row { key: number; description: string; /** Printed small under the work. */ detail: string; quantity: string; unit: string; price: string }
const blank = (key: number): Row => ({ key, description: '', detail: '', quantity: '1', unit: 'paket', price: '' });

interface Props { clients?: ClientRead[]; invoice?: InvoiceOverview; items?: InvoiceItemRead[]; onDirty?: (dirty: boolean) => void }

export function InvoiceForm({ clients = [], invoice, items = [], onDirty }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [clientId, setClientId] = useState(invoice?.client_id ?? '');
  const [dueDate, setDueDate] = useState(invoice?.due_date ?? jakartaDate(7));
  const [practice, setPractice] = useState(false);
  const [notes, setNotes] = useState(invoice?.notes ?? '');
  const [rows, setRows] = useState<Row[]>(items.length ? items.map((item, key) => ({ key, description: item.description.split('\n')[0]!, detail: item.description.split('\n').slice(1).join(' '), quantity: String(Number(item.quantity)), unit: item.unit, price: String(Number(item.unit_price)) })) : [blank(0)]);
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const total = rows.reduce((sum, row) => sum + (Number(row.quantity) || 0) * (Number(row.price) || 0), 0);
  const change = (key: number, part: Partial<Row>) => { onDirty?.(true); setRows(rows.map((row) => (row.key === key ? { ...row, ...part } : row))); };

  function submit(event: FormEvent) {
    event.preventDefault();
    setMessage(null);
    start(async () => {
      try {
        const result = await saveInvoiceDraftAction({
          invoiceId: invoice?.id ?? null, clientId: clientId || null, dueDate: dueDate || null, notes: notes || null,
          items: rows.map((row) => ({ description: [row.description.trim(), row.detail.trim()].filter(Boolean).join('\n'), quantity: Number(row.quantity), unit: row.unit, unit_price: Number(row.price) })),
        });
        if (!result.success) { setMessage({ error: true, text: result.error.message }); return; }
        onDirty?.(false);
        if (invoice) { setMessage({ error: false, text: 'Draft tersimpan.' }); router.refresh(); return; }
        if (practice) await markInvoicePracticeAction(result.data, true);
        router.push(`/finance/invoices/${result.data}`);
      } catch { setMessage({ error: true, text: 'Koneksi terputus. Muat ulang halaman, lalu periksa apakah draft sudah tersimpan.' }); }
    });
  }

  return (
    <form onSubmit={submit} className="space-y-5 rounded-lg border border-border bg-surface p-4 sm:p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        {!invoice && (
          <label className="text-sm text-muted-foreground">Klien
            <select required value={clientId} onChange={(e) => setClientId(e.target.value)} className={field}>
              <option value="">Pilih klien</option>
              {clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}
            </select>
          </label>
        )}
        <label className="text-sm text-muted-foreground">Jatuh tempo
          <input type="date" required value={dueDate} onChange={(e) => { onDirty?.(true); setDueDate(e.target.value); }} className={field} />
        </label>
      </div>
      <fieldset className="space-y-3">
        <legend className="mb-2 font-semibold text-foreground">Yang ditagih</legend>
        {rows.map((row, index) => (
          <div key={row.key} className="grid grid-cols-2 gap-3 border-b border-border pb-4 sm:grid-cols-[minmax(0,1fr)_5rem_6rem_9rem_2.25rem] sm:items-end">
            <label className="col-span-2 text-sm text-muted-foreground sm:col-span-1">Pekerjaan<input required maxLength={150} value={row.description} onChange={(e) => change(row.key, { description: e.target.value })} className={field} /></label>
            <label className="text-sm text-muted-foreground">Jumlah<input required type="number" min="0.001" step="0.001" value={row.quantity} onChange={(e) => change(row.key, { quantity: e.target.value })} className={field} /></label>
            <label className="text-sm text-muted-foreground">Satuan<input required maxLength={30} value={row.unit} onChange={(e) => change(row.key, { unit: e.target.value })} className={field} /></label>
            <label className="text-sm text-muted-foreground">Harga (Rp)<MoneyInput required value={row.price} onChange={(price) => change(row.key, { price })} className={field} /></label>
            <label className="order-last col-span-2 text-sm text-muted-foreground sm:col-span-4">Rincian (boleh kosong)<input maxLength={340} value={row.detail} onChange={(e) => change(row.key, { detail: e.target.value })} className={field} /></label>
            <Button type="button" variant="ghost" size="icon" disabled={rows.length === 1} aria-label={`Hapus baris ${index + 1}`} onClick={() => { onDirty?.(true); setRows(rows.filter((item) => item.key !== row.key)); }}><Trash2 aria-hidden="true" /></Button>
          </div>
        ))}
        <Button type="button" variant="outline" size="sm" onClick={() => { onDirty?.(true); setRows([...rows, blank(Math.max(...rows.map((row) => row.key)) + 1)]); }}><Plus aria-hidden="true" />Tambah baris</Button>
      </fieldset>
      <label className="block text-sm text-muted-foreground">Catatan untuk klien (boleh kosong)
        <textarea rows={2} maxLength={2000} value={notes} onChange={(e) => { onDirty?.(true); setNotes(e.target.value); }} className={field} />
      </label>
      {!invoice && <PracticeCheckbox checked={practice} onChange={setPractice} />}
      {message && <p role={message.error ? 'alert' : 'status'} className={`text-sm ${message.error ? 'text-danger' : 'text-success'}`}>{message.text}</p>}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <p className="text-sm text-muted-foreground">Total <strong className="ml-2 text-lg text-foreground">{rupiah(total)}</strong></p>
        <Button type="submit" disabled={pending}>{pending ? 'Menyimpan...' : 'Simpan draft'}</Button>
      </div>
    </form>
  );
}
