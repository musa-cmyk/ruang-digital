import Link from 'next/link';
import { TriangleAlert } from 'lucide-react';
import { Button } from '@ruang-digital/ui/components/button';
import { LineChart } from '@/components/charts/LineChart';
import { PageHeader, PageLayout } from '@/components/page';
import { PREVIEWS, type PreviewConfig, type PreviewId } from '@/lib/preview/modules';

const MONTHS = ['Bulan 1', 'Bulan 2', 'Bulan 3', 'Bulan 4', 'Bulan 5', 'Bulan 6'];

/** Shows how an unbuilt menu will look. It reads and saves nothing. */
export function PreviewModule({ id }: { id: PreviewId }) {
  const preview: PreviewConfig = PREVIEWS[id];
  return (
    <PageLayout>
      <PageHeader title={preview.title} description={preview.purpose} actions={preview.action ? <Button disabled title="Belum berfungsi">{preview.action}</Button> : undefined} />
      <div role="note" className="flex items-start gap-3 rounded-lg border border-warning/40 bg-warning/10 p-4 text-sm">
        <TriangleAlert className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden="true" />
        <p className="text-foreground"><strong className="block">Menu ini belum berfungsi</strong>Ini baru contoh tampilan. Semua nama dan angka di bawah karangan, dan tidak ada yang disimpan. <Link href="/menu" className="font-semibold text-accent-text underline">Atur menu</Link></p>
      </div>
      <dl className="grid gap-3 sm:grid-cols-3">
        {preview.figures.map(([label, value]) => <div key={label} className="rounded-lg border border-dashed border-border bg-surface p-4"><dt className="text-sm text-muted-foreground">{label}</dt><dd className="mt-1 text-xl font-semibold tabular-nums text-foreground">{value}</dd></div>)}
      </dl>
      {preview.chart && <LineChart title="Contoh grafik" labels={MONTHS} series={preview.chart} note="Angka contoh, bukan keuanganmu." />}
      <div className="overflow-x-auto rounded-lg border border-dashed border-border bg-surface">
        <table className="w-full min-w-[36rem] text-sm">
          <caption className="px-4 pt-4 text-left font-semibold text-foreground">Contoh isi</caption>
          <thead><tr className="border-b border-border text-left text-muted-foreground">{preview.columns.map((column) => <th key={column} className="px-4 py-3 font-medium">{column}</th>)}</tr></thead>
          <tbody>{preview.rows.map((row) => <tr key={row.join()} className="border-b border-border/70 last:border-0">{row.map((cell, index) => <td key={index} className={`px-4 py-3 ${index === 0 ? 'font-medium text-foreground' : 'text-muted-foreground'}`}>{cell}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </PageLayout>
  );
}
