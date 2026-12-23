'use client';

import { useState, useTransition, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ReceiptText } from 'lucide-react';
import { Button } from '@ruang-digital/ui/components/button';
import { createInvoiceFromQuotationAction } from '@/lib/finance/actions';
import { jakartaDate, rupiah } from '@/lib/finance/format';

const field = 'mt-1 block w-full min-w-0 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring/50';

export function BillQuotation({ versionId, total }: { versionId: string; total: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [kind, setKind] = useState('percent');
  const [percent, setPercent] = useState('50');
  const [error, setError] = useState('');
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const due = String(new FormData(event.currentTarget).get('due'));
    setError('');
    start(async () => {
      try {
        const result = await createInvoiceFromQuotationAction(versionId, kind === 'percent' ? Number(percent) : null, due);
        if (result.success) router.push(`/finance/invoices/${result.data}`); else setError(result.error.message);
      } catch { setError('Koneksi terputus. Periksa daftar invoice sebelum mencoba lagi.'); }
    });
  }
  return (
    <form onSubmit={submit} className="space-y-3 rounded-lg border border-border p-4">
      <h2 className="font-semibold text-foreground">Buat invoice</h2>
      <label className="block text-sm text-muted-foreground">Yang ditagih
        <select value={kind} onChange={(e) => setKind(e.target.value)} className={field}><option value="percent">Uang muka atau termin</option><option value="rest">Semua yang belum ditagih</option></select>
      </label>
      {kind === 'percent' && <label className="block text-sm text-muted-foreground">Persentase dari {rupiah(total)}
        <input type="number" required min="1" max="100" step="0.01" value={percent} onChange={(e) => setPercent(e.target.value)} className={field} />
        <span className="mt-1 block text-foreground">{rupiah(Math.round((total * (Number(percent) || 0)) / 100))}</span></label>}
      <label className="block text-sm text-muted-foreground">Jatuh tempo<input name="due" type="date" required defaultValue={jakartaDate(7)} className={field} /></label>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <Button type="submit" disabled={pending} className="w-full"><ReceiptText aria-hidden="true" />{pending ? 'Membuat...' : 'Buat draft invoice'}</Button>
    </form>
  );
}
