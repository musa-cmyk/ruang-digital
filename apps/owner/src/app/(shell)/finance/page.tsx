import Link from 'next/link';
import { Button } from '@ruang-digital/ui/components/button';
import { LineChart } from '@/components/charts/LineChart';
import { Figures, LoadError, MoveList } from '@/components/finance/MoneyParts';
import { PageHeader, PageLayout } from '@/components/page';
import { jakartaDate, rupiah } from '@/lib/finance/format';
import { monthName, monthTotals, shiftMonth, total } from '@/lib/finance/money';
import { loadMoney } from '@/lib/finance/service';

export default async function FinancePage() {
  const book = await loadMoney();
  const month = jakartaDate().slice(0, 7);
  const before = shiftMonth(month, -1);
  const actions = <div className="flex flex-wrap gap-2"><Button asChild variant="outline"><Link href="/finance/expenses">Catat pengeluaran</Link></Button><Button asChild variant="outline"><Link href="/finance/revenue">Catat pemasukan</Link></Button></div>;
  if (!book.success) return <PageLayout><PageHeader title="Ringkasan uang" description="Masuk, keluar, dan sisanya." /><LoadError message={book.error.message} /></PageLayout>;
  const { moves, unpaid, unpaidCount } = book.data;
  const months = monthTotals(moves, month);
  const net = (period: string) => total(moves, 'IN', period) - total(moves, 'OUT', period);
  const last = (value: number) => `${monthName(before, true)}: ${rupiah(value)}`;
  return (
    <PageLayout>
      <PageHeader title="Ringkasan uang" description={`Masuk, keluar, dan sisanya di ${monthName(month, true)}.`} actions={actions} />
      <Figures items={[
        { label: 'Uang masuk', value: total(moves, 'IN', month), note: last(total(moves, 'IN', before)), href: '/finance/revenue' },
        { label: 'Uang keluar', value: total(moves, 'OUT', month), note: last(total(moves, 'OUT', before)), href: '/finance/expenses' },
        { label: 'Sisa bulan ini', value: net(month), note: last(net(before)), href: '/finance/cash-flow' },
        { label: 'Belum dibayar klien', value: unpaid, note: unpaidCount ? `${unpaidCount} invoice` : 'Tidak ada tagihan terbuka', href: '/finance/invoices' },
      ]} />
      <LineChart title="6 bulan terakhir" labels={months.map((row) => monthName(row.month))} series={[{ name: 'Uang masuk', values: months.map((row) => row.in) }, { name: 'Uang keluar', values: months.map((row) => row.out) }]} note="Hanya uang yang benar-benar masuk dan keluar. Pembayaran uji coba tidak dihitung." />
      <section className="rounded-lg border border-border bg-surface p-4 sm:p-5">
        <h2 className="font-semibold text-foreground">Terakhir terjadi</h2>
        <MoveList moves={moves.slice(0, 6)} empty="Belum ada uang masuk atau keluar yang tercatat. Mulai dari satu pengeluaran kecil, misalnya biaya domain." />
      </section>
    </PageLayout>
  );
}
