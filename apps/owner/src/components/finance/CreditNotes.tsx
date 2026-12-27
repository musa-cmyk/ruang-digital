'use client';

import { useState, useTransition, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Plus } from 'lucide-react';
import { Button } from '@ruang-digital/ui/components/button';
import type { CreditNoteRead, InvoiceOverview } from '@ruang-digital/types';
import { useConfirm } from '@/components/crm/useConfirm';
import { MoneyInput } from '@/components/form/MoneyInput';
import { issueCreditNoteAction } from '@/lib/finance/actions';
import { rupiah, shortDate } from '@/lib/finance/format';

const field = 'mt-1 block w-full min-w-0 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring/50';

export function CreditNotes({ notes, invoices, initialInvoiceId }: { notes: CreditNoteRead[]; invoices: InvoiceOverview[]; initialInvoiceId?: string }) {
  const router = useRouter();
  const { ask, dialog } = useConfirm();
  const [pending, start] = useTransition();
  const open = invoices.filter((invoice) => invoice.status === 'ISSUED' && Number(invoice.balance) > 0);
  const [adding, setAdding] = useState(open.some((invoice) => invoice.id === initialInvoiceId));
  const [invoiceId, setInvoiceId] = useState(open.find((invoice) => invoice.id === initialInvoiceId)?.id ?? '');
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const chosen = open.find((invoice) => invoice.id === invoiceId);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const amount = Number(data.get('amount'));
    const reason = String(data.get('reason') ?? '').trim();
    if (!chosen) return;
    if (!(await ask({ title: `Kurangi tagihan ${rupiah(amount)}?`, description: `Sisa tagihan ${chosen.invoice_number} untuk ${chosen.client_name} menjadi ${rupiah(Number(chosen.balance) - amount)}. Nota kredit tidak bisa diubah atau dihapus.`, confirmLabel: 'Terbitkan nota kredit', variant: 'primary' }))) return;
    setMessage(null);
    start(async () => {
      try {
        const result = await issueCreditNoteAction(chosen.id, amount, reason);
        setMessage({ error: !result.success, text: result.success ? `${result.data} terbit. Sisa tagihannya sudah berkurang.` : result.error.message });
        if (result.success) { setAdding(false); setInvoiceId(''); router.refresh(); }
      } catch { setMessage({ error: true, text: 'Koneksi terputus. Muat ulang halaman dan periksa hasilnya sebelum mencoba lagi.' }); }
    });
  }
  return (
    <section className="space-y-4">
      {dialog}
      {!adding && <Button disabled={open.length === 0} onClick={() => { setMessage(null); setAdding(true); }}><Plus aria-hidden="true" />Buat nota kredit</Button>}
      {message && <p role={message.error ? 'alert' : 'status'} className={`rounded-md border p-3 text-sm ${message.error ? 'border-danger/40 text-danger' : 'border-success/40 text-success'}`}>{message.text}</p>}
      {adding && (
        <form onSubmit={submit} className="grid gap-4 rounded-lg border border-border bg-surface p-4 sm:grid-cols-2 sm:p-5">
          <label className="text-sm text-muted-foreground sm:col-span-2">Invoice<select required value={invoiceId} onChange={(event) => setInvoiceId(event.target.value)} className={field}><option value="">Pilih invoice</option>{open.map((invoice) => <option key={invoice.id} value={invoice.id}>{invoice.invoice_number}, {invoice.client_name}, sisa {rupiah(invoice.balance)}</option>)}</select></label>
          <label className="text-sm text-muted-foreground">Dikurangi berapa (Rp)<MoneyInput name="amount" required className={field} /></label>
          <label className="text-sm text-muted-foreground">Alasannya<input name="reason" required minLength={3} maxLength={500} placeholder="Contoh: satu halaman tidak jadi dibuat" className={field} /></label>
          <div className="flex gap-2 sm:col-span-2"><Button type="submit" disabled={pending}>{pending ? 'Memproses...' : 'Lanjut'}</Button><Button type="button" variant="outline" disabled={pending} onClick={() => setAdding(false)}>Batal</Button></div>
        </form>
      )}
      <div className="rounded-lg border border-border bg-surface px-4 text-sm sm:px-5">
        {notes.length === 0 ? <p className="py-5 text-muted-foreground">Belum ada nota kredit.{open.length === 0 && ' Tombolnya aktif kalau ada invoice terbit yang belum lunas.'}</p> : (
          <ul className="divide-y divide-border/70">{notes.map((note) => {
            const invoice = invoices.find((row) => row.id === note.invoice_id);
            return (
              <li key={note.id} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 py-3">
                <div className="min-w-0"><p className="font-medium text-foreground">{note.credit_number}</p><p className="text-muted-foreground">{shortDate(note.created_at)}, {note.reason}</p>
                  <Link href={`/finance/invoices/${note.invoice_id}`} className="font-medium text-accent-text hover:underline">{invoice ? `${invoice.invoice_number}, ${invoice.client_name}` : 'Buka invoice'}</Link></div>
                <span className="font-semibold tabular-nums text-foreground">−{rupiah(note.amount)}</span>
              </li>
            );
          })}</ul>
        )}
      </div>
    </section>
  );
}
