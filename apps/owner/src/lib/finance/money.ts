import type { CashEntryRead } from '@ruang-digital/types';

/** One amount that came in or went out. Everything on the money pages is calculated from these. */
export interface MoneyMove { id: string; date: string; direction: 'IN' | 'OUT'; amount: number; title: string; source: string; category: string | null; projectId: string | null; href: string | null }
export interface PaymentFact { id: string; paidAt: string; amount: number; status: 'VALID' | 'REVERSED'; isTest: boolean; clientName: string; invoiceId: string | null; invoiceNumber: string | null }
export interface MonthTotal { month: string; in: number; out: number }

export const OUT_CATEGORY: Record<string, string> = { DOMAIN_HOSTING: 'Domain dan hosting', SUBSCRIPTION: 'Langganan aplikasi dan AI', ASSET: 'Gambar, ikon, dan bahan', SERVICE: 'Bayar orang lain', PROMOTION: 'Promosi', TRANSPORT: 'Transport', FEE: 'Biaya admin', OTHER: 'Lainnya' };
export const IN_CATEGORY: Record<string, string> = { PRODUCT_SALE: 'Penjualan produk digital', OTHER: 'Lainnya' };

const JAKARTA = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' });
const MONTH = new Intl.DateTimeFormat('id-ID', { month: 'short', year: '2-digit', timeZone: 'UTC' });
const LONG_MONTH = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' });

export const monthName = (month: string, long = false) => (long ? LONG_MONTH : MONTH).format(new Date(`${month}-01T00:00:00Z`));
export function shiftMonth(month: string, by: number): string {
  const [year, index] = month.split('-').map(Number) as [number, number];
  return new Date(Date.UTC(year, index - 1 + by, 1)).toISOString().slice(0, 7);
}

/** Practice payments and reversed ones are not money. Newest first. */
export function moneyMoves(payments: PaymentFact[], entries: CashEntryRead[]): MoneyMove[] {
  return [
    ...payments.filter((payment) => payment.status === 'VALID' && !payment.isTest).map((payment): MoneyMove => ({
      id: payment.id, date: JAKARTA.format(new Date(payment.paidAt)), direction: 'IN', amount: Number(payment.amount), title: payment.clientName, source: payment.clientName, category: null, projectId: null,
      href: payment.invoiceId ? `/finance/invoices/${payment.invoiceId}` : '/finance/payments',
    })),
    ...entries.map((entry): MoneyMove => {
      const label = (entry.direction === 'IN' ? IN_CATEGORY : OUT_CATEGORY)[entry.category] ?? entry.category;
      return { id: entry.id, date: entry.entry_date, direction: entry.direction, amount: Number(entry.amount), title: entry.description, source: label, category: label, projectId: entry.project_id, href: entry.direction === 'IN' ? '/finance/revenue' : '/finance/expenses' };
    }),
  ].sort((a, b) => b.date.localeCompare(a.date));
}

export const total = (moves: MoneyMove[], direction: 'IN' | 'OUT', period = '') => moves.reduce((sum, move) => (move.direction === direction && move.date.startsWith(period) ? sum + move.amount : sum), 0);

/** The last `count` months ending with `month`, oldest first. */
export function monthTotals(moves: MoneyMove[], month: string, count = 6): MonthTotal[] {
  return Array.from({ length: count }, (_, index) => shiftMonth(month, index - count + 1)).map((key) => ({ month: key, in: total(moves, 'IN', key), out: total(moves, 'OUT', key) }));
}

/** Largest first. */
export function bySource(moves: MoneyMove[], direction: 'IN' | 'OUT', period: string): Array<{ source: string; count: number; amount: number }> {
  const groups = new Map<string, { count: number; amount: number }>();
  for (const move of moves) {
    if (move.direction !== direction || !move.date.startsWith(period)) continue;
    const group = groups.get(move.source) ?? { count: 0, amount: 0 };
    groups.set(move.source, { count: group.count + 1, amount: group.amount + move.amount });
  }
  return [...groups].map(([source, group]) => ({ source, ...group })).sort((a, b) => b.amount - a.amount);
}

export interface ProjectFact { id: string; name: string; clientName: string; quotationId: string | null; agreed: number | null }
export interface ProjectMoney extends ProjectFact { received: number; spent: number; now: number; expected: number | null }

/** Money received is matched to a project through its quotation; costs through the project chosen on the entry. */
export function projectMoney(projects: ProjectFact[], received: Array<{ quotationId: string; amount: number }>, entries: CashEntryRead[]): ProjectMoney[] {
  return projects.map((project) => {
    const income = project.quotationId ? received.filter((row) => row.quotationId === project.quotationId).reduce((sum, row) => sum + Number(row.amount), 0) : 0;
    const spent = entries.filter((entry) => entry.direction === 'OUT' && entry.project_id === project.id).reduce((sum, entry) => sum + Number(entry.amount), 0);
    return { ...project, received: income, spent, now: income - spent, expected: project.agreed === null ? null : project.agreed - spent };
  });
}
