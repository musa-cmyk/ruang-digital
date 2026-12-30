import Link from 'next/link';
import { Button } from '@ruang-digital/ui/components/button';
import { PageHeader, PageLayout } from '@/components/page';
import { listClients } from '@/lib/crm/clients-service';
import { listLeads } from '@/lib/crm/leads-service';
import { INVOICE_STATUS, rupiah, shortDate, WEBSITE_URL } from '@/lib/finance/format';
import { listInvoices } from '@/lib/finance/service';
import { PurchasesClient } from '@/components/sales/PurchasesClient';
import { mailsFor } from '@/lib/mails/service';
import { listPurchases, stockedCodes } from '@/lib/purchases/service';
import { PROJECT_STATUS } from '@/lib/projects/labels';
import { listProjects } from '@/lib/projects/service';
import { ordersFrom, type Order } from '@/lib/sales/orders';
import { listQuotationSummaries } from '@/lib/sales/quotations-service';

const STEP: Record<Order['step'], { label: string; tone: string }> = {
  BILL: { label: 'Perlu dibuatkan invoice', tone: 'text-warning' }, PAY: { label: 'Menunggu pembayaran', tone: 'text-warning' }, START: { label: 'Siap dikerjakan', tone: 'text-info' },
  WORK: { label: 'Sedang dikerjakan', tone: 'text-info' }, DONE: { label: 'Beres', tone: 'text-success' },
};
const action = (order: Order) => order.step === 'BILL' ? { href: `/sales/quotations/${order.id}`, label: 'Buat invoice' } : order.step === 'PAY' ? { href: `/finance/invoices/${order.invoices.find((invoice) => invoice.status !== 'PAID')?.id ?? order.invoices[0]!.id}`, label: 'Buka invoice' }
  : order.step === 'START' ? { href: `/projects/new?penawaran=${order.versionId}`, label: 'Buat proyek' } : { href: `/projects/${order.project!.id}`, label: 'Buka proyek' };

export default async function SalesOrdersPage() {
  const [purchases, stock, quotations, invoices, projects, clients, leads] = await Promise.all([listPurchases(), stockedCodes(), listQuotationSummaries(), listInvoices(), listProjects(), listClients({ includeArchived: true }), listLeads({ includeArchived: true })]);
  const mails = purchases.success ? await mailsFor(purchases.data.filter((item) => item.status === 'PAID' && item.buyer_email).slice(0, 100).map((item) => item.id)) : [];
  const failed = [quotations, invoices, projects, clients, leads].find((result) => !result.success);
  const names = new Map([...(clients.success ? clients.data.map((client) => [client.id, client.name] as const) : []), ...(leads.success ? leads.data.map((lead) => [lead.id, lead.contact_name] as const) : [])]);
  const orders = quotations.success && invoices.success && projects.success ? ordersFrom(quotations.data, invoices.data, projects.data, names) : [];
  return (
    <PageLayout>
      <PageHeader title="Pesanan" description="Pembelian template dari situs, dan pekerjaan yang sudah disetujui klien." />
      {purchases.success ? <PurchasesClient items={purchases.data} mails={mails} stock={stock.success ? stock.data : null} siteUrl={WEBSITE_URL} /> : <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-danger">{purchases.error.message}</p>}
      <h2 className="font-semibold text-foreground">Pesanan pengerjaan</h2>
      {failed && !failed.success ? <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-danger">{failed.error.message}</p>
        : orders.length === 0 ? <p className="rounded-lg border border-dashed border-border bg-surface p-6 text-sm text-muted-foreground">Belum ada pesanan. Begitu klien menyetujui penawaran lewat tautannya, pesanannya muncul di sini.</p> : (
          <ul className="space-y-3">{orders.map((order) => (
            <li key={order.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-lg border border-border bg-surface p-4 text-sm sm:p-5">
              <div className="min-w-0 flex-1 basis-64 space-y-1">
                <p className="font-semibold text-foreground"><Link href={`/sales/quotations/${order.id}`} className="hover:underline">{order.number}</Link>, {order.name}</p>
                <p className={`font-medium ${STEP[order.step].tone}`}>{STEP[order.step].label}</p>
                <p className="tabular-nums text-muted-foreground">{shortDate(order.date)}, nilai {rupiah(order.total)}{order.billed > 0 && `, dibayar ${rupiah(order.paid)} dari ${rupiah(order.billed)} yang ditagih`}</p>
                {order.invoices.length > 0 && <p className="text-muted-foreground">{order.invoices.map((invoice, index) => <span key={invoice.id}>{index > 0 && ', '}<Link href={`/finance/invoices/${invoice.id}`} className="hover:underline">{invoice.number ?? 'Invoice draft'}</Link> ({INVOICE_STATUS[invoice.status].label})</span>)}</p>}
                {order.project && <p className="text-muted-foreground">{order.project.name}, {PROJECT_STATUS[order.project.status].label}, {order.project.progress}% selesai</p>}
              </div>
              <Button asChild variant={['BILL', 'START'].includes(order.step) ? 'default' : 'outline'}><Link href={action(order).href}>{action(order).label}</Link></Button>
            </li>
          ))}</ul>
        )}
    </PageLayout>
  );
}
