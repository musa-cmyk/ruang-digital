import Link from 'next/link';
import { PageHeader, PageLayout } from '@/components/page';
import { listPayments } from '@/lib/finance/service';
import { PAYMENT_METHOD, rupiah, shortDate } from '@/lib/finance/format';

export default async function PaymentsPage() {
  const result = await listPayments();
  return (
    <PageLayout>
      <PageHeader title="Pembayaran" description="Semua uang yang tercatat masuk, otomatis maupun dicatat sendiri." />
      {!result.success ? <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-danger">Pembayaran gagal dimuat: {result.error.message}</p>
        : result.data.length === 0 ? <p className="rounded-lg border border-dashed border-border bg-surface p-8 text-sm text-muted-foreground">Belum ada pembayaran. Terbitkan invoice, lalu kirim tautan bayarnya ke klien.</p> : (
          <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
            {result.data.map(({ payment, clientName, invoices, unallocated }) => (
              <li key={payment.id} className="flex flex-wrap items-start justify-between gap-3 px-4 py-4 text-sm sm:px-5">
                <div className="space-y-0.5">
                  <p className="font-semibold text-foreground">{clientName}</p>
                  <p className="text-muted-foreground">{shortDate(payment.paid_at)}, {PAYMENT_METHOD[payment.method]}</p>
                  {payment.is_test && <p className="font-medium text-warning">Uji coba, bukan uang sungguhan</p>}
                  {payment.status === 'REVERSED' && <p className="text-muted-foreground">Dibatalkan: {payment.reversal_reason}</p>}
                  {payment.status === 'VALID' && unallocated > 0 && <p className="font-medium text-danger">{rupiah(unallocated)} tidak masuk ke invoice mana pun. Kemungkinan klien membayar dua kali atau invoicenya sudah dibatalkan.</p>}
                </div>
                <div className="text-right">
                  <p className={`font-semibold tabular-nums ${payment.status === 'REVERSED' ? 'text-muted-foreground line-through' : 'text-foreground'}`}>{rupiah(payment.amount)}</p>
                  {invoices.map((invoice) => <Link key={invoice.id} href={`/finance/invoices/${invoice.id}`} className="block text-accent-text hover:underline">{invoice.number}</Link>)}
                </div>
              </li>
            ))}
          </ul>
        )}
    </PageLayout>
  );
}
