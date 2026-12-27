import Link from 'next/link';
import { Button } from '@ruang-digital/ui/components/button';
import { Figures, LoadError } from '@/components/finance/MoneyParts';
import { PageHeader, PageLayout } from '@/components/page';
import { PrintDocument } from '@/components/print/PrintDocument';
import { PrintButton } from '@/components/reports/PrintButton';
import { jakartaDate, longDate, rupiah } from '@/lib/finance/format';
import { monthName, shiftMonth } from '@/lib/finance/money';
import type { ReportRow } from '@/lib/reports/month';
import { loadReport } from '@/lib/reports/service';
import { getBusinessSettingsSnapshot } from '@/lib/settings/service';

const show = (row: ReportRow) => (row.money ? rupiah(row.value) : row.value.toLocaleString('id-ID'));

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ bulan?: string }> }) {
  const { bulan } = await searchParams;
  const now = jakartaDate().slice(0, 7);
  const month = bulan && /^20\d\d-(0[1-9]|1[0-2])$/.test(bulan) && bulan <= now ? bulan : now;
  const [report, settings] = await Promise.all([loadReport(month), getBusinessSettingsSnapshot()]);
  const name = monthName(month, true);
  const sections = report.success ? report.data.sections.filter((section) => section.rows.length > 0) : [];
  return (
    <PageLayout>
      {report.success && (
        <PrintDocument title={`Laporan ${name}`} business={settings.success ? settings.data.businessProfile : null} meta={[['Dicetak', longDate(new Date().toISOString())], ...(month === now ? [['Catatan', 'Bulan masih berjalan'] as [string, string]] : [])]}>
          {[{ title: 'Ringkasan', rows: report.data.figures }, ...sections].map((section) => (
            <section key={section.title} className="mt-[7mm] break-inside-avoid"><h2 className="border-b-2 border-[#0B1220] pb-1 text-[11pt] font-bold">{section.title}</h2>
              <dl className="text-[9.5pt] tabular-nums">{section.rows.map((row) => <div key={row.label} className="flex justify-between border-b border-[#D5DAE1] py-1.5"><dt>{row.label}</dt><dd className="font-semibold">{show(row)}</dd></div>)}</dl></section>
          ))}
        </PrintDocument>
      )}
      <div className="space-y-6 print:hidden">
        <PageHeader title={`Laporan ${name}`} description="Tersusun sendiri dari catatanmu. Dokumen uji coba tidak dihitung." actions={report.success ? <PrintButton title={`Laporan Ruang Digital ${name}`} /> : undefined} />
        <nav aria-label="Pilih bulan" className="flex flex-wrap gap-2">
          <Button asChild variant="outline"><Link href={`/reports?bulan=${shiftMonth(month, -1)}`}>{monthName(shiftMonth(month, -1), true)}</Link></Button>
          {month < now && <Button asChild variant="outline"><Link href={`/reports?bulan=${shiftMonth(month, 1)}`}>{monthName(shiftMonth(month, 1), true)}</Link></Button>}
        </nav>
        {!report.success ? <LoadError message={report.error.message} /> : (
          <>
            <Figures items={report.data.figures} />
            <div className="grid gap-4 lg:grid-cols-2">{sections.map((section) => (
              <section key={section.title} className="rounded-lg border border-border bg-surface p-4 sm:p-5"><h2 className="font-semibold text-foreground">{section.title}</h2>
                <dl className="mt-2 divide-y divide-border/70 text-sm">{section.rows.map((row) => <div key={row.label} className="flex justify-between gap-4 py-2.5"><dt className="text-muted-foreground">{row.label}</dt><dd className="shrink-0 font-medium tabular-nums text-foreground">{show(row)}</dd></div>)}</dl></section>
            ))}</div>
            {month === now && <p className="text-sm text-muted-foreground">Bulan ini masih berjalan, jadi angkanya masih bisa berubah.</p>}
          </>
        )}
      </div>
    </PageLayout>
  );
}
