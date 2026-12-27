import type { InvoiceOverview, ProjectOverview, QuotationRead, QuotationVersionRead } from '@ruang-digital/types';

export interface Order {
  id: string; number: string; name: string; total: number; date: string; versionId: string;
  invoices: Array<{ id: string; number: string | null; status: InvoiceOverview['payment_status'] }>;
  billed: number; paid: number; project: { id: string; name: string; progress: number; status: ProjectOverview['status'] } | null;
  /** What to do next, in order: bill, wait for money, start the work, finish it. */
  step: 'BILL' | 'PAY' | 'START' | 'WORK' | 'DONE';
}

/** An order is a quotation the client agreed to: accepted through its link, billed, or already a project. Nothing is stored twice. */
export function ordersFrom(quotations: Array<{ quotation: QuotationRead; versions: QuotationVersionRead[] }>, invoices: InvoiceOverview[], projects: ProjectOverview[], names: Map<string, string>): Order[] {
  return quotations.flatMap(({ quotation, versions }): Order[] => {
    if (quotation.is_practice) return [];
    const ids = versions.map((version) => version.id);
    const bills = invoices.filter((invoice) => invoice.quotation_version_id && ids.includes(invoice.quotation_version_id) && invoice.status !== 'VOID' && !invoice.is_practice);
    const project = projects.find((row) => row.quotation_version_id && ids.includes(row.quotation_version_id) && row.status !== 'CANCELLED') ?? null;
    const version = versions.find((row) => row.accepted_at) ?? versions.find((row) => row.id === (bills[0]?.quotation_version_id ?? project?.quotation_version_id));
    if (!version) return [];
    const live = bills.filter((invoice) => invoice.status === 'ISSUED');
    const billed = live.reduce((sum, invoice) => sum + Number(invoice.total) - Number(invoice.credited), 0);
    const paid = live.reduce((sum, invoice) => sum + Number(invoice.paid), 0);
    const settled = live.length === bills.length && paid >= billed;
    const step: Order['step'] = bills.length === 0 ? 'BILL' : project ? (project.status !== 'COMPLETED' ? 'WORK' : settled ? 'DONE' : 'PAY') : live.length === 0 ? 'BILL' : paid > 0 || billed === 0 ? 'START' : 'PAY';
    return [{ id: quotation.id, number: quotation.quotation_number ?? 'Penawaran', name: names.get(quotation.client_id ?? quotation.lead_id ?? '') ?? '-', total: Number(version.total), date: version.accepted_at ?? version.created_at, versionId: version.id,
      invoices: bills.map((invoice) => ({ id: invoice.id, number: invoice.invoice_number, status: invoice.payment_status })), billed, paid,
      project: project && { id: project.id, name: project.name, progress: project.progress, status: project.status }, step }];
  }).sort((a, b) => Number(a.step === 'DONE') - Number(b.step === 'DONE') || b.date.localeCompare(a.date));
}
