import Link from 'next/link';
import { Plus } from 'lucide-react';
import { Button } from '@ruang-digital/ui/components/button';
import { PageHeader, PageLayout } from '@/components/page';
import { InvoiceStatusBadge } from '@/components/finance/InvoiceStatusBadge';
import { PracticeBadge } from '@/components/finance/PracticeMark';
import { isOpenInvoice } from '@/lib/dashboard/attention';
import { listInvoices } from '@/lib/finance/service';
import { rupiah, shortDate } from '@/lib/finance/format';

export default async function InvoicesPage() {
  const result = await listInvoices();
  const open = result.success ? result.data.filter(isOpenInvoice) : [];
  const sum = (rows: typeof open) => rupiah(rows.reduce((total, invoice) => total + Number(invoice.balance), 0));
  const overdue = open.filter((invoice) => invoice.payment_status === 'OVERDUE');
  return (
    <PageLayout>
      <PageHeader title="Invoice" description="Tagihan ke klien dan status pembayarannya." actions={<Button asChild><Link href="/finance/invoices/new"><Plus aria-hidden="true" />Buat invoice</Link></Button>} />
      {!result.success ? <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-danger">Invoice gagal dimuat: {result.error.message}</p> : (
        <>
          <dl className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-border bg-surface p-4"><dt className="text-sm text-muted-foreground">Belum dibayar ({open.length})</dt><dd className="mt-1 text-2xl font-semibold tabular-nums text-foreground">{sum(open)}</dd></div>
            <div className="rounded-lg border border-border bg-surface p-4"><dt className="text-sm text-muted-foreground">Lewat jatuh tempo ({overdue.length})</dt><dd className={`mt-1 text-2xl font-semibold tabular-nums ${overdue.length ? 'text-danger' : 'text-foreground'}`}>{sum(overdue)}</dd></div>
          </dl>
          {result.data.length === 0 ? <p className="rounded-lg border border-dashed border-border bg-surface p-8 text-sm text-muted-foreground">Belum ada invoice. Buat dari penawaran yang sudah terbit, atau tekan Buat invoice.</p> : (
            <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
              {[...result.data].sort((a, b) => Number(a.is_practice) - Number(b.is_practice)).map((invoice) => (
                <li key={invoice.id}><Link href={`/finance/invoices/${invoice.id}`} className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 hover:bg-surface-elevated sm:px-5">
                  <div className="min-w-0"><p className="font-semibold text-foreground">{invoice.invoice_number ?? 'Draft'} {invoice.is_practice && <PracticeBadge />}</p><p className="truncate text-sm text-muted-foreground">{invoice.client_name}{invoice.due_date && `, jatuh tempo ${shortDate(invoice.due_date)}`}</p></div>
                  <div className="flex items-center gap-4"><InvoiceStatusBadge status={invoice.payment_status} /><span className="min-w-28 text-right font-semibold tabular-nums text-foreground">{rupiah(invoice.total)}</span></div>
                </Link></li>
              ))}
            </ul>
          )}
        </>
      )}
    </PageLayout>
  );
}
