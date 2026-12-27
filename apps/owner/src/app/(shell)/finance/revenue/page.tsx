import { LineChart } from '@/components/charts/LineChart';
import { CashEntries } from '@/components/finance/CashEntries';
import { Figures, LoadError } from '@/components/finance/MoneyParts';
import { PageHeader, PageLayout } from '@/components/page';
import { jakartaDate, rupiah } from '@/lib/finance/format';
import { bySource, monthName, monthTotals, shiftMonth, total } from '@/lib/finance/money';
import { loadMoney } from '@/lib/finance/service';

export default async function FinanceRevenuePage() {
  const book = await loadMoney();
  const month = jakartaDate().slice(0, 7);
  const year = month.slice(0, 4);
  if (!book.success) return <PageLayout><PageHeader title="Pendapatan" description="Uang yang benar-benar sudah kamu terima." /><LoadError message={book.error.message} /></PageLayout>;
  const { moves, entries } = book.data;
  const months = monthTotals(moves, month);
  const sources = bySource(moves, 'IN', year);
  return (
    <PageLayout>
      <PageHeader title="Pendapatan" description="Uang yang benar-benar sudah kamu terima. Pembayaran invoice masuk sendiri ke sini." />
      <Figures items={[{ label: 'Bulan ini', value: total(moves, 'IN', month), note: `${monthName(shiftMonth(month, -1), true)}: ${rupiah(total(moves, 'IN', shiftMonth(month, -1)))}` }, { label: `Sepanjang ${year}`, value: total(moves, 'IN', year) }]} />
      <LineChart title="Pendapatan 6 bulan terakhir" labels={months.map((row) => monthName(row.month))} series={[{ name: 'Pendapatan', values: months.map((row) => row.in) }]} />
      <section className="rounded-lg border border-border bg-surface p-4 sm:p-5">
        <h2 className="font-semibold text-foreground">Datang dari mana, {year}</h2>
        {sources.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">Belum ada uang masuk tahun ini. Catat pembayaran di halaman invoice, atau catat pemasukan lain di bawah.</p>
          : <ul className="mt-2 divide-y divide-border/70 text-sm">{sources.map((row) => <li key={row.source} className="flex justify-between gap-4 py-2.5"><span className="text-foreground">{row.source}<span className="block text-muted-foreground">{row.count} kali</span></span><span className="font-medium tabular-nums text-foreground">{rupiah(row.amount)}</span></li>)}</ul>}
      </section>
      <CashEntries direction="IN" entries={entries.filter((entry) => entry.direction === 'IN')} />
    </PageLayout>
  );
}
