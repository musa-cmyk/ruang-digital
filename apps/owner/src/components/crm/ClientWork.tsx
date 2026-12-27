import Link from 'next/link';
import { Plus } from 'lucide-react';
import { Button } from '@ruang-digital/ui/components/button';
import type { InvoiceOverview, ProjectOverview, QuotationRead, QuotationVersionRead } from '@ruang-digital/types';
import { PracticeBadge } from '@/components/finance/PracticeMark';
import { InvoiceStatusBadge } from '@/components/finance/InvoiceStatusBadge';
import { ProjectStatusBadge } from '@/components/projects/ProjectParts';
import { isOpenInvoice } from '@/lib/dashboard/attention';
import { rupiah, shortDate } from '@/lib/finance/format';
import { quotationStatus } from '@/lib/sales/labels';

interface Props {
  clientId: string;
  active: boolean;
  quotations: Array<{ quotation: QuotationRead; latestVersion: QuotationVersionRead | null }> | null;
  invoices: InvoiceOverview[] | null;
  projects: ProjectOverview[] | null;
}
const ROW = 'flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm hover:bg-surface-elevated';

/** Everything made for one client. `null` means that part could not be loaded. */
export function ClientWork({ clientId, active, quotations, invoices, projects }: Props) {
  const unpaid = invoices?.filter(isOpenInvoice).reduce((sum, invoice) => sum + Number(invoice.balance), 0);
  const paid = invoices?.filter((invoice) => invoice.status === 'ISSUED' && !invoice.is_practice).reduce((sum, invoice) => sum + Number(invoice.paid), 0);
  const section = (title: string, rows: React.ReactNode[] | undefined, empty: string) => (
    <section>
      <h2 className="mb-2 font-semibold text-foreground">{title}{rows && rows.length > 0 && ` (${rows.length})`}</h2>
      {!rows ? <p role="alert" className="text-sm text-danger">Gagal dimuat. Muat ulang halaman.</p>
        : rows.length === 0 ? <p className="rounded-lg border border-dashed border-border bg-surface p-4 text-sm text-muted-foreground">{empty}</p>
        : <ul className="divide-y divide-border rounded-lg border border-border bg-surface">{rows}</ul>}
    </section>
  );
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
          <div><dt className="text-muted-foreground">Belum dibayar</dt><dd className="text-lg font-semibold tabular-nums text-foreground">{unpaid === undefined ? '-' : rupiah(unpaid)}</dd></div>
          <div><dt className="text-muted-foreground">Sudah dibayar</dt><dd className="text-lg font-semibold tabular-nums text-foreground">{paid === undefined ? '-' : rupiah(paid)}</dd></div>
        </dl>
        {active && <Button asChild><Link href={`/sales/quotations?klien=${clientId}`}><Plus aria-hidden="true" />Buat penawaran</Link></Button>}
      </div>
      {section('Proyek', projects?.map((project) => <li key={project.id}><Link href={`/projects/${project.id}`} className={ROW}><span><span className="block font-semibold text-foreground">{project.name}</span><span className="text-muted-foreground">{project.progress}% selesai{project.deadline && `, tenggat ${shortDate(project.deadline)}`}</span></span><ProjectStatusBadge status={project.status} /></Link></li>), 'Belum ada proyek. Buat dari penawaran yang sudah terbit.')}
      {section('Invoice', invoices?.map((invoice) => <li key={invoice.id}><Link href={`/finance/invoices/${invoice.id}`} className={ROW}><span><span className="block font-semibold text-foreground">{invoice.invoice_number ?? 'Draft'} {invoice.is_practice && <PracticeBadge />}</span><span className="tabular-nums text-muted-foreground">{rupiah(invoice.total)}</span></span><InvoiceStatusBadge status={invoice.payment_status} /></Link></li>), 'Belum ada invoice.')}
      {section('Penawaran', quotations?.map(({ quotation, latestVersion }) => <li key={quotation.id}><Link href={`/sales/quotations/${quotation.id}`} className={ROW}><span><span className="block font-semibold text-foreground">{quotation.quotation_number ?? 'Penawaran baru'} {quotation.is_practice && <PracticeBadge />}</span><span className="tabular-nums text-muted-foreground">{latestVersion ? rupiah(latestVersion.total) : '-'}</span></span><span className="text-muted-foreground">{latestVersion && quotationStatus(latestVersion.status)}</span></Link></li>), 'Belum ada penawaran untuk klien ini.')}
    </div>
  );
}
