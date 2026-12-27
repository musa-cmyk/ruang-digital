import type { CreditNoteRead, InboundRequestRead, InvoiceOverview, ProjectOverview, QuotationRead, QuotationVersionRead, WorkRecordRead } from '@ruang-digital/types';
import { bySource, total, type MoneyMove } from '../finance/money.ts';

export interface ReportInput {
  month: string; moves: MoneyMove[]; invoices: InvoiceOverview[]; credits: CreditNoteRead[]; requests: InboundRequestRead[]; projects: ProjectOverview[]; records: WorkRecordRead[]; visitors: number;
  quotations: Array<{ quotation: QuotationRead; versions: QuotationVersionRead[] }>;
}
export type ReportRow = { label: string; value: number; money?: boolean };
export interface Report { figures: ReportRow[]; sections: Array<{ title: string; rows: ReportRow[] }> }

const DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' });
/** One month in numbers, all counted from what is already recorded. Practice documents never count. */
export function monthReport({ month, moves, invoices, credits, requests, projects, records, visitors, quotations }: ReportInput): Report {
  const inMonth = (at: string | null) => Boolean(at) && (at!.length === 10 ? at! : DAY.format(new Date(at!))).startsWith(month);
  const real = invoices.filter((invoice) => !invoice.is_practice);
  const issued = real.filter((invoice) => invoice.status === 'ISSUED' && inMonth(invoice.issued_at));
  const credited = credits.filter((credit) => inMonth(credit.created_at) && real.some((invoice) => invoice.id === credit.invoice_id));
  const sum = (rows: Array<{ value: number }>) => rows.reduce((all, row) => all + Number(row.value), 0);
  const count = (kind: WorkRecordRead['kind'], test: (record: WorkRecordRead) => boolean) => records.filter((record) => record.kind === kind && test(record)).length;
  const income = total(moves, 'IN', month);
  const spent = total(moves, 'OUT', month);
  const quotes = quotations.filter(({ quotation }) => !quotation.is_practice);
  return {
    figures: [{ label: 'Uang masuk', value: income, money: true }, { label: 'Uang keluar', value: spent, money: true }, { label: 'Selisih', value: income - spent, money: true }],
    sections: [
      { title: 'Uang masuk dari', rows: bySource(moves, 'IN', month).map((row) => ({ label: row.source, value: row.amount, money: true })) },
      { title: 'Uang keluar untuk', rows: bySource(moves, 'OUT', month).map((row) => ({ label: row.source, value: row.amount, money: true })) },
      { title: 'Tagihan', rows: [
        { label: 'Invoice terbit', value: issued.length }, { label: 'Nilai yang ditagih', value: sum(issued.map((invoice) => ({ value: invoice.total }))), money: true },
        ...(credited.length ? [{ label: 'Dikurangi nota kredit', value: sum(credited.map((credit) => ({ value: credit.amount }))), money: true }] : []),
        { label: 'Belum dibayar sampai sekarang (semua bulan)', value: sum(real.filter((invoice) => ['ISSUED', 'PARTIALLY_PAID', 'OVERDUE'].includes(invoice.payment_status)).map((invoice) => ({ value: invoice.balance }))), money: true },
      ] },
      { title: 'Calon pekerjaan', rows: [
        { label: 'Pengunjung situs', value: visitors }, { label: 'Pesan masuk', value: requests.filter((request) => inMonth(request.created_at)).length },
        { label: 'Penawaran dibuat', value: quotes.filter(({ quotation }) => inMonth(quotation.created_at)).length }, { label: 'Penawaran disetujui', value: quotes.filter(({ versions }) => versions.some((version) => inMonth(version.accepted_at))).length },
      ] },
      { title: 'Pekerjaan', rows: [
        { label: 'Proyek dimulai', value: projects.filter((project) => inMonth(project.start_date ?? project.created_at)).length }, { label: 'Proyek selesai', value: projects.filter((project) => project.status === 'COMPLETED' && inMonth(project.status_changed_at)).length },
        { label: 'Permintaan klien masuk', value: count('REQUEST', (record) => inMonth(record.created_at)) }, { label: 'Penayangan', value: count('DEPLOYMENT', (record) => inMonth(record.start_date)) }, { label: 'Gangguan', value: count('INCIDENT', (record) => inMonth(record.start_date)) },
      ] },
    ],
  };
}
