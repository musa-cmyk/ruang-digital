import Link from 'next/link';
import { rupiah, shortDate } from '@/lib/finance/format';
import type { MoneyMove } from '@/lib/finance/money';

export function Figures({ items }: { items: Array<{ label: string; value: number; note?: string; href?: string }> }) {
  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-[repeat(auto-fit,minmax(0,1fr))]">
      {items.map(({ label, value, note, href }) => (
        <li key={label} className="rounded-lg border border-border bg-surface p-4">
          <span className="block text-sm text-muted-foreground">{href ? <Link href={href} className="hover:underline">{label}</Link> : label}</span>
          <span className={`mt-1 block text-2xl font-semibold tabular-nums ${value < 0 ? 'text-danger' : 'text-foreground'}`}>{rupiah(value)}</span>
          {note && <span className="mt-1 block text-sm text-muted-foreground">{note}</span>}
        </li>
      ))}
    </ul>
  );
}

export function MoveList({ moves, empty }: { moves: MoneyMove[]; empty: string }) {
  if (moves.length === 0) return <p className="mt-2 text-sm text-muted-foreground">{empty}</p>;
  return (
    <ul className="mt-2 divide-y divide-border/70 text-sm">
      {moves.map((move) => (
        <li key={`${move.direction}${move.id}`} className="flex items-start justify-between gap-4 py-3">
          <div className="min-w-0">{move.href ? <Link href={move.href} className="font-medium text-foreground hover:underline">{move.title}</Link> : <span className="font-medium text-foreground">{move.title}</span>}
            <p className="text-muted-foreground">{shortDate(move.date)}, {move.category ?? 'Pembayaran invoice'}</p></div>
          <span className={`shrink-0 font-semibold tabular-nums ${move.direction === 'IN' ? 'text-success' : 'text-foreground'}`}>{move.direction === 'IN' ? '+' : '−'} {rupiah(move.amount)}</span>
        </li>
      ))}
    </ul>
  );
}

export function LoadError({ message }: { message: string }) {
  return <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-danger">Data keuangan gagal dimuat: {message}</p>;
}
