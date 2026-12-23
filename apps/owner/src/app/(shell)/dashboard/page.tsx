import Link from 'next/link';
import { ChevronRight, FileText, FolderKanban, Inbox, ListChecks, ReceiptText, UserPlus } from 'lucide-react';
import { Button } from '@ruang-digital/ui/components/button';
import { PageHeader, PageLayout } from '@/components/page';
import { listInboundRequests } from '@/lib/crm/inbox-service';
import { listLeads } from '@/lib/crm/leads-service';
import { attentionItems, isOpenInvoice, receivedThisMonth, type AttentionKind } from '@/lib/dashboard/attention';
import { jakartaDate, rupiah } from '@/lib/finance/format';
import { listInvoices, listPayments } from '@/lib/finance/service';
import { isClosed } from '@/lib/projects/labels';
import { listOpenTasks, listProjects } from '@/lib/projects/service';
import { listQuotationSummaries } from '@/lib/sales/quotations-service';

const ICONS: Record<AttentionKind, typeof Inbox> = { invoice: ReceiptText, inbox: Inbox, lead: UserPlus, quotation: FileText, project: FolderKanban, task: ListChecks };

export default async function DashboardPage() {
  const [invoices, payments, requests, leads, quotations, projects, tasks] = await Promise.all([listInvoices(), listPayments(), listInboundRequests(), listLeads(), listQuotationSummaries(), listProjects(), listOpenTasks()]);
  const failed = [[invoices, 'invoice'], [payments, 'pembayaran'], [requests, 'inbox'], [leads, 'leads'], [quotations, 'penawaran'], [projects, 'proyek'], [tasks, 'tugas']] as const;
  const missing = failed.filter(([result]) => !result.success).map(([, name]) => name);
  const today = jakartaDate();
  const open = invoices.success ? invoices.data.filter(isOpenInvoice) : [];
  const overdue = open.filter((invoice) => invoice.payment_status === 'OVERDUE');
  const sum = (rows: typeof open) => rows.reduce((total, invoice) => total + Number(invoice.balance), 0);
  const items = attentionItems({
    today,
    invoices: invoices.success ? invoices.data : [], requests: requests.success ? requests.data : [],
    leads: leads.success ? leads.data : [], quotations: quotations.success ? quotations.data : [],
    projects: projects.success ? projects.data : [], tasks: tasks.success ? tasks.data : [],
  });
  const figures = [
    { label: 'Uang masuk bulan ini', value: payments.success ? rupiah(receivedThisMonth(payments.data.map((row) => row.payment), today)) : null, href: '/finance/payments' },
    { label: 'Belum dibayar klien', value: invoices.success ? rupiah(sum(open)) : null, href: '/finance/invoices' },
    { label: 'Lewat jatuh tempo', value: invoices.success ? rupiah(sum(overdue)) : null, href: '/finance/invoices', alert: overdue.length > 0 },
    { label: 'Proyek berjalan', value: projects.success ? String(projects.data.filter((project) => !isClosed(project.status)).length) : null, href: '/projects' },
  ];
  return (
    <PageLayout>
      <PageHeader title="Dashboard" description={new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(new Date())} />
      {missing.length > 0 && <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-danger">Data {missing.join(', ')} gagal dimuat, jadi ringkasan ini belum lengkap. Muat ulang halaman untuk mencoba lagi.</p>}
      <ul className="grid grid-cols-2 gap-3 xl:grid-cols-4 xl:gap-4">
        {figures.map((figure) => (
          <li key={figure.label}><Link href={figure.href} className="block h-full rounded-lg border border-border bg-surface p-4 hover:bg-surface-elevated">
            <span className="block text-sm text-muted-foreground">{figure.label}</span>
            <span className={`mt-1 block text-lg font-semibold tabular-nums sm:text-2xl ${figure.alert ? 'text-danger' : 'text-foreground'}`}>{figure.value ?? 'Gagal dimuat'}</span>
          </Link></li>
        ))}
      </ul>
      <section aria-labelledby="attention" className="space-y-3">
        <h2 id="attention" className="text-lg font-semibold text-foreground">Perlu ditangani{items.length > 0 && ` (${items.length})`}</h2>
        {items.length === 0 ? (missing.length === 0 && (
          <div className="space-y-4 rounded-lg border border-dashed border-border bg-surface p-6 sm:p-8">
            <p className="text-sm text-muted-foreground">Tidak ada yang menunggu. Permintaan baru, follow-up, tagihan, proyek, dan tugas yang mendekati tenggat akan muncul di sini.</p>
            <div className="flex flex-wrap gap-2"><Button asChild variant="outline"><Link href="/crm/leads">Lihat leads</Link></Button><Button asChild variant="outline"><Link href="/sales/quotations">Lihat penawaran</Link></Button></div>
          </div>
        )) : (
          <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
            {items.map((item) => {
              const Icon = ICONS[item.kind];
              return (
                <li key={`${item.kind}-${item.id}`}><Link href={item.href} className="flex items-center gap-3 px-4 py-3.5 hover:bg-surface-elevated sm:px-5">
                  <Icon className={`size-5 shrink-0 ${item.late ? 'text-danger' : 'text-muted-foreground'}`} aria-hidden="true" />
                  <span className="min-w-0 flex-1"><span className="block font-semibold text-foreground">{item.title}</span><span className={`block text-sm ${item.late ? 'text-danger' : 'text-muted-foreground'}`}>{item.detail}</span></span>
                  {item.amount !== undefined && <span className="shrink-0 text-sm font-semibold tabular-nums text-foreground">{rupiah(item.amount)}</span>}
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                </Link></li>
              );
            })}
          </ul>
        )}
      </section>
    </PageLayout>
  );
}
