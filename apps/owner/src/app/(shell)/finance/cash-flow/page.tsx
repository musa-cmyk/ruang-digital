import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@ruang-digital/ui/components/button';
import { Figures, LoadError, MoveList } from '@/components/finance/MoneyParts';
import { PageHeader, PageLayout } from '@/components/page';
import { jakartaDate } from '@/lib/finance/format';
import { monthName, shiftMonth, total } from '@/lib/finance/money';
import { loadMoney } from '@/lib/finance/service';

export default async function FinanceCashFlowPage({ searchParams }: { searchParams: Promise<{ bulan?: string }> }) {
  const [{ bulan }, book] = await Promise.all([searchParams, loadMoney()]);
  const current = jakartaDate().slice(0, 7);
  const month = /^20[2-9]\d-(0[1-9]|1[0-2])$/.test(bulan ?? '') && bulan! <= current ? bulan! : current;
  const moves = book.success ? book.data.moves.filter((move) => move.date.startsWith(month)) : [];
  const income = total(moves, 'IN'), spent = total(moves, 'OUT');
  return (
    <PageLayout>
      <PageHeader title="Arus kas" description="Semua uang masuk dan keluar, urut tanggal." />
      {!book.success ? <LoadError message={book.error.message} /> : (
        <>
          <nav aria-label="Pilih bulan" className="flex items-center gap-2">
            <Button asChild variant="outline" size="sm"><Link href={`/finance/cash-flow?bulan=${shiftMonth(month, -1)}`} aria-label={`Ke ${monthName(shiftMonth(month, -1), true)}`}><ChevronLeft aria-hidden="true" /></Link></Button>
            <h2 className="min-w-40 text-center font-semibold text-foreground">{monthName(month, true)}</h2>
            {month < current ? <Button asChild variant="outline" size="sm"><Link href={`/finance/cash-flow?bulan=${shiftMonth(month, 1)}`} aria-label={`Ke ${monthName(shiftMonth(month, 1), true)}`}><ChevronRight aria-hidden="true" /></Link></Button> : <Button variant="outline" size="sm" disabled aria-label="Ini bulan terbaru"><ChevronRight aria-hidden="true" /></Button>}
          </nav>
          <Figures items={[{ label: 'Uang masuk', value: income }, { label: 'Uang keluar', value: spent }, { label: 'Selisih', value: income - spent }]} />
          <section className="rounded-lg border border-border bg-surface p-4 sm:p-5"><h2 className="font-semibold text-foreground">Rinciannya</h2><MoveList moves={moves} empty={`Tidak ada uang masuk atau keluar di ${monthName(month, true)}.`} /></section>
        </>
      )}
    </PageLayout>
  );
}
