import { CashEntries } from '@/components/finance/CashEntries';
import { Figures, LoadError } from '@/components/finance/MoneyParts';
import { PageHeader, PageLayout } from '@/components/page';
import { jakartaDate, rupiah } from '@/lib/finance/format';
import { bySource, monthName, shiftMonth, total } from '@/lib/finance/money';
import { loadMoney } from '@/lib/finance/service';

export default async function FinanceExpensesPage() {
  const book = await loadMoney();
  const month = jakartaDate().slice(0, 7);
  const year = month.slice(0, 4);
  return (
    <PageLayout>
      <PageHeader title="Pengeluaran" description="Uang yang keluar untuk usaha dan untuk proyek tertentu." />
      {!book.success ? <LoadError message={book.error.message} /> : (
        <>
          <Figures items={[{ label: 'Bulan ini', value: total(book.data.moves, 'OUT', month), note: `${monthName(shiftMonth(month, -1), true)}: ${rupiah(total(book.data.moves, 'OUT', shiftMonth(month, -1)))}` }, { label: `Sepanjang ${year}`, value: total(book.data.moves, 'OUT', year) }]} />
          <CashEntries direction="OUT" entries={book.data.entries.filter((entry) => entry.direction === 'OUT')} projects={book.data.projects.map(({ id, name }) => ({ id, name }))} />
          {bySource(book.data.moves, 'OUT', year).length > 1 && (
            <section className="rounded-lg border border-border bg-surface p-4 sm:p-5">
              <h2 className="font-semibold text-foreground">Paling banyak keluar untuk apa, {year}</h2>
              <ul className="mt-2 divide-y divide-border/70 text-sm">{bySource(book.data.moves, 'OUT', year).map((row) => <li key={row.source} className="flex justify-between gap-4 py-2.5"><span className="text-foreground">{row.source}</span><span className="font-medium tabular-nums text-foreground">{rupiah(row.amount)}</span></li>)}</ul>
            </section>
          )}
        </>
      )}
    </PageLayout>
  );
}
