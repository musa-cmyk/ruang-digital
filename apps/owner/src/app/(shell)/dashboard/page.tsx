import Link from 'next/link';
import { Button } from '@ruang-digital/ui/components/button';
import { LineChart } from '@/components/charts/LineChart';
import { PageHeader, PageLayout } from '@/components/page';
import { AttentionList } from '@/components/page/AttentionList';
import { LiveClock } from '@/components/page/LiveClock';
import { isOpenInvoice, monthlyMoney } from '@/lib/dashboard/attention';
import { loadAttention } from '@/lib/dashboard/load';
import { jakartaDate, rupiah } from '@/lib/finance/format';
import { listPayments } from '@/lib/finance/service';
import { isClosed } from '@/lib/projects/labels';

export default async function DashboardPage() {
  const [{ items, invoices, projects, missing: parts }, payments] = await Promise.all([loadAttention(), listPayments()]);
  const missing = payments.success ? parts : [...parts, 'pembayaran'];
  const open = invoices.success ? invoices.data.filter(isOpenInvoice) : [];
  const overdue = open.filter((invoice) => invoice.payment_status === 'OVERDUE');
  const sum = (rows: typeof open) => rows.reduce((total, invoice) => total + Number(invoice.balance), 0);
  const money = payments.success && invoices.success ? monthlyMoney(payments.data.map((row) => row.payment), invoices.data, jakartaDate()) : null;
  const figures = [
    { label: 'Uang masuk bulan ini', value: money ? rupiah(money.received.at(-1) ?? 0) : null, href: '/finance/payments' },
    { label: 'Belum dibayar klien', value: invoices.success ? rupiah(sum(open)) : null, href: '/finance/invoices' },
    { label: 'Lewat jatuh tempo', value: invoices.success ? rupiah(sum(overdue)) : null, href: '/finance/invoices', alert: overdue.length > 0 },
    { label: 'Proyek berjalan', value: projects.success ? String(projects.data.filter((project) => !isClosed(project.status)).length) : null, href: '/projects' },
  ];
  return (
    <PageLayout>
      <PageHeader title="Dashboard" description="Yang perlu kamu tahu hari ini." actions={<LiveClock now={new Date().toISOString()} />} />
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
        {items.length > 0 ? <AttentionList items={items} /> : missing.length === 0 && (
          <div className="space-y-4 rounded-lg border border-dashed border-border bg-surface p-6 sm:p-8">
            <p className="text-sm text-muted-foreground">Tidak ada yang menunggu. Permintaan baru, follow-up, tagihan, proyek, dan tugas yang mendekati tenggat akan muncul di sini.</p>
            <div className="flex flex-wrap gap-2"><Button asChild variant="outline"><Link href="/projects">Lihat proyek</Link></Button><Button asChild variant="outline"><Link href="/sales/quotations">Lihat penawaran</Link></Button></div>
          </div>
        )}
      </section>
      {money && <LineChart title="Uang masuk dan tagihan, 6 bulan terakhir" labels={money.labels} series={[{ name: 'Uang masuk', values: money.received }, { name: 'Ditagihkan', values: money.billed }]} note="Bulan terakhir masih berjalan. Pembayaran uji coba dan invoice yang dibatalkan tidak dihitung." />}
    </PageLayout>
  );
}
