/**
 * @file apps/owner/src/lib/finance/service.ts
 * @description Owner access to invoices and payments. All writes are checked database functions.
 */

import type { CashDirection, CashEntryRead, CreditNoteRead, CrmError, CrmResult, InvoiceItemInput, InvoiceItemRead, InvoiceOverview, PaymentAllocationRead, PaymentRead } from '@ruang-digital/types';
import { createClient } from '../supabase/server';
import { getAuthorizedWorkspace } from '../crm/auth';
import { moneyMoves, projectMoney, type MoneyMove, type PaymentFact, type ProjectMoney } from './money';

const MESSAGES: Array<[RegExp, string]> = [
  [/exceeds the quotation/i, 'Totalnya melebihi nilai penawaran. Kurangi persentase atau batalkan invoice lain untuk penawaran ini.'],
  [/fully billed/i, 'Seluruh nilai penawaran ini sudah dibuatkan invoice.'],
  [/must be issued before billing/i, 'Terbitkan penawarannya dulu sebelum membuat invoice.'],
  [/needs a client/i, 'Penawaran ini masih untuk lead. Buat penawaran untuk klien supaya bisa ditagih.'],
  [/active client not found/i, 'Pilih klien yang masih aktif.'],
  [/between 1 and 100 items/i, 'Isi minimal satu pekerjaan.'],
  [/due date/i, 'Isi tanggal jatuh tempo dulu.'],
  [/invoice total must be/i, 'Total invoice harus lebih dari nol dan tanpa sen.'],
  [/keeps its mark/i, 'Invoice ini sudah punya nota kredit, jadi tandanya tidak bisa diubah.'],
  [/accept credit notes/i, 'Nota kredit hanya untuk invoice yang sudah terbit.'],
  [/exceeds the invoice balance/i, 'Jumlahnya melebihi sisa tagihan.'],
  [/payment must be a whole/i, 'Jumlah pembayaran harus lebih dari nol dan tanpa sen.'],
  [/cannot be a practice/i, 'Invoice ini pernah menerima uang sungguhan, jadi tidak bisa ditandai uji coba.'],
  [/still a practice quotation/i, 'Penawarannya masih ditandai uji coba. Ubah tandanya di halaman penawaran.'],
  [/real money/i, 'Invoice ini pernah menerima uang sungguhan, jadi tidak bisa dihapus. Batalkan saja supaya riwayatnya tetap ada.'],
  [/entry date/i, 'Tanggalnya tidak boleh di masa depan.'],
  [/cannot be in the future/i, 'Tanggal pembayaran tidak boleh di masa depan.'],
  [/valid payment cannot be voided/i, 'Invoice yang sudah menerima pembayaran tidak bisa dibatalkan. Batalkan pembayarannya dulu.'],
  [/immutable|only draft/i, 'Invoice yang sudah terbit tidak bisa diubah. Batalkan lalu buat yang baru.'],
  [/only issued invoices/i, 'Pembayaran hanya bisa dicatat pada invoice yang sudah terbit.'],
  [/reason is required/i, 'Tulis alasannya, minimal 3 huruf.'],
  [/not found/i, 'Data tidak ditemukan.'],
];

function financeError(error: { message?: string; code?: string }): CrmError {
  if (error.code === '42501') return { code: 'UNAUTHORIZED', message: 'Sesi tidak punya akses. Silakan login kembali.' };
  if (error.code === '23514' || error.code === '22P02' || error.code === '22003') return { code: 'VALIDATION_ERROR', message: 'Ada isian yang belum benar. Periksa jumlah, satuan, dan harga.' };
  const known = MESSAGES.find(([pattern]) => pattern.test(error.message ?? ''));
  return known ? { code: 'CONFLICT', message: known[1] } : { code: 'DATABASE_ERROR', message: 'Data belum bisa diproses. Coba lagi sebentar.' };
}

async function ownerClient() {
  const supabase = await createClient();
  return { supabase, owner: await getAuthorizedWorkspace(supabase) };
}

export async function listInvoices(): Promise<CrmResult<InvoiceOverview[]>> {
  const { supabase, owner } = await ownerClient();
  if (!owner.success) return owner;
  const { data, error } = await supabase.from('invoice_overview').select('*').eq('workspace_id', owner.data.workspaceId).order('created_at', { ascending: false });
  return error ? { success: false, error: financeError(error) } : { success: true, data: data ?? [] };
}

export type InvoicePayment = PaymentRead & { allocated: number };
export interface InvoiceDetail { invoice: InvoiceOverview; items: InvoiceItemRead[]; payments: InvoicePayment[]; credits: CreditNoteRead[] }

export async function getInvoice(id: string): Promise<CrmResult<InvoiceDetail>> {
  const { supabase, owner } = await ownerClient();
  if (!owner.success) return owner;
  const [invoice, items, allocations, credits] = await Promise.all([
    supabase.from('invoice_overview').select('*').eq('id', id).eq('workspace_id', owner.data.workspaceId).maybeSingle(),
    supabase.from('invoice_items').select('*').eq('invoice_id', id).order('sort_order'),
    supabase.from('payment_allocations').select('*').eq('invoice_id', id),
    supabase.from('credit_notes').select('*').eq('invoice_id', id).order('created_at'),
  ]);
  const failed = invoice.error ?? items.error ?? allocations.error ?? credits.error;
  if (failed) return { success: false, error: financeError(failed) };
  if (!invoice.data) return { success: false, error: { code: 'NOT_FOUND', message: 'Invoice tidak ditemukan.' } };
  const links = (allocations.data ?? []) as PaymentAllocationRead[];
  let payments: InvoicePayment[] = [];
  if (links.length) {
    const result = await supabase.from('payments').select('*').in('id', links.map((link) => link.payment_id)).order('paid_at', { ascending: false });
    if (result.error) return { success: false, error: financeError(result.error) };
    payments = ((result.data ?? []) as PaymentRead[]).map((payment) => ({ ...payment, allocated: links.find((link) => link.payment_id === payment.id)!.amount }));
  }
  return { success: true, data: { invoice: invoice.data, items: items.data ?? [], payments, credits: credits.data ?? [] } };
}

/** How the buyer paid on the site, which says more than "e-wallet". */
export async function purchaseWay(invoiceId: string): Promise<string | null> {
  const { supabase, owner } = await ownerClient();
  if (!owner.success) return null;
  const { data } = await supabase.from('purchases').select('method').eq('workspace_id', owner.data.workspaceId).eq('invoice_id', invoiceId).maybeSingle();
  return data?.method ?? null;
}

export interface PaymentRow { payment: PaymentRead; clientName: string; invoices: Array<{ id: string; number: string }>; unallocated: number }

export async function listPayments(): Promise<CrmResult<PaymentRow[]>> {
  const { supabase, owner } = await ownerClient();
  if (!owner.success) return owner;
  const [payments, allocations, invoices, clients] = await Promise.all([
    supabase.from('payments').select('*').eq('workspace_id', owner.data.workspaceId).order('paid_at', { ascending: false }),
    supabase.from('payment_allocations').select('*'),
    supabase.from('invoice_overview').select('*').eq('workspace_id', owner.data.workspaceId),
    supabase.from('clients').select('id, name').eq('workspace_id', owner.data.workspaceId),
  ]);
  const failed = payments.error ?? allocations.error ?? invoices.error ?? clients.error;
  if (failed) return { success: false, error: financeError(failed) };
  const links = (allocations.data ?? []) as PaymentAllocationRead[];
  return {
    success: true,
    data: ((payments.data ?? []) as PaymentRead[]).map((payment) => {
      const own = links.filter((link) => link.payment_id === payment.id);
      return {
        payment,
        clientName: clients.data?.find((client) => client.id === payment.client_id)?.name ?? '-',
        invoices: own.map((link) => ({ id: link.invoice_id, number: invoices.data?.find((invoice) => invoice.id === link.invoice_id)?.invoice_number ?? '-' })),
        unallocated: payment.amount - own.reduce((sum, link) => sum + Number(link.amount), 0),
      };
    }),
  };
}

type OwnerClient = Awaited<ReturnType<typeof ownerClient>>['supabase'];

async function run<T>(call: (supabase: OwnerClient) => PromiseLike<{ data: T | null; error: { message: string; code: string } | null }>): Promise<CrmResult<T>> {
  const { supabase, owner } = await ownerClient();
  if (!owner.success) return owner;
  const { data, error } = await call(supabase);
  return error ? { success: false, error: financeError(error) } : { success: true, data: data as T };
}

export interface SaveInvoiceInput { invoiceId: string | null; clientId: string | null; dueDate: string | null; notes: string | null; items: InvoiceItemInput[] }

export const saveInvoiceDraft = (input: SaveInvoiceInput) => run<string>((db) => db.rpc('save_invoice_draft', {
  p_invoice_id: input.invoiceId, p_client_id: input.clientId, p_due_date: input.dueDate, p_notes: input.notes,
  p_items: input.items.map(({ description, quantity, unit, unit_price }) => ({ description, quantity, unit, unit_price })),
}));
export const createInvoiceFromQuotation = (versionId: string, percent: number | null, dueDate: string | null) =>
  run<string>((db) => db.rpc('create_invoice_from_quotation', { p_version_id: versionId, p_percent: percent, p_due_date: dueDate }));
export const issueInvoice = (id: string) => run<string>((db) => db.rpc('issue_invoice', { p_invoice_id: id }));
export const voidInvoice = (id: string, reason: string) => run<undefined>((db) => db.rpc('void_invoice', { p_invoice_id: id, p_reason: reason }));
export const deleteInvoice = (id: string) => run<undefined>((db) => db.rpc('delete_invoice', { p_invoice_id: id }));
export const markInvoicePractice = (id: string, practice: boolean) => run<undefined>((db) => db.rpc('mark_practice', { p_kind: 'invoice', p_id: id, p_practice: practice }));
export const reversePayment = (id: string, reason: string) => run<undefined>((db) => db.rpc('reverse_payment', { p_payment_id: id, p_reason: reason }));

export const issueCreditNote = (invoiceId: string, amount: number, reason: string) => run<string>((db) => db.rpc('issue_credit_note', { p_invoice_id: invoiceId, p_amount: amount, p_reason: reason }));
export const listCreditNotes = () => run<CreditNoteRead[]>((db) => db.from('credit_notes').select('*').order('created_at', { ascending: false }));

export interface RecordPaymentInput { requestId: string; invoiceId: string; amount: number; method: string; paidOn: string; reference: string | null }

export const recordPayment = (input: RecordPaymentInput) => run<string>((db) => db.rpc('record_invoice_payment', {
  p_request_id: input.requestId, p_invoice_id: input.invoiceId, p_amount: input.amount, p_method: input.method, p_paid_on: input.paidOn, p_reference: input.reference,
}));

export interface CashEntryInput { date: string; description: string; category: string; amount: number; projectId: string | null; note: string | null }

export async function saveCashEntry(id: string | null, direction: CashDirection, input: CashEntryInput): Promise<CrmResult<null>> {
  const { supabase, owner } = await ownerClient();
  if (!owner.success) return owner;
  const values = { entry_date: input.date, description: input.description.trim(), category: input.category, amount: input.amount, project_id: input.projectId, note: input.note?.trim() || null };
  const { error } = id
    ? await supabase.from('cash_entries').update(values).eq('id', id)
    : await supabase.from('cash_entries').insert({ ...values, workspace_id: owner.data.workspaceId, direction });
  return error ? { success: false, error: financeError(error) } : { success: true, data: null };
}

export async function deleteCashEntry(id: string): Promise<CrmResult<null>> {
  const { supabase, owner } = await ownerClient();
  if (!owner.success) return owner;
  const { error } = await supabase.from('cash_entries').delete().eq('id', id);
  return error ? { success: false, error: financeError(error) } : { success: true, data: null };
}

export interface MoneyBook { moves: MoneyMove[]; entries: CashEntryRead[]; unpaid: number; unpaidCount: number; projects: ProjectMoney[] }

/** Everything the money pages need, read once. Nothing here is typed by hand. */
export async function loadMoney(): Promise<CrmResult<MoneyBook>> {
  const { supabase, owner } = await ownerClient();
  if (!owner.success) return owner;
  const [payments, allocations, invoices, clients, entries, projects, versions] = await Promise.all([
    supabase.from('payments').select('*').eq('workspace_id', owner.data.workspaceId),
    supabase.from('payment_allocations').select('*'),
    supabase.from('invoice_overview').select('*').eq('workspace_id', owner.data.workspaceId),
    supabase.from('clients').select('id, name').eq('workspace_id', owner.data.workspaceId),
    supabase.from('cash_entries').select('*').eq('workspace_id', owner.data.workspaceId).order('entry_date', { ascending: false }).order('created_at', { ascending: false }),
    supabase.from('project_overview').select('*').order('created_at', { ascending: false }),
    supabase.from('quotation_versions').select('id, quotation_id, total'),
  ]);
  const failed = payments.error ?? allocations.error ?? invoices.error ?? clients.error ?? entries.error ?? projects.error ?? versions.error;
  if (failed) return { success: false, error: financeError(failed) };
  const links = (allocations.data ?? []) as PaymentAllocationRead[];
  const bills = (invoices.data ?? []) as InvoiceOverview[];
  const rows = (payments.data ?? []) as PaymentRead[];
  const book = (entries.data ?? []) as CashEntryRead[];
  const facts = rows.map((payment): PaymentFact => {
    const invoice = bills.find((bill) => bill.id === links.find((link) => link.payment_id === payment.id)?.invoice_id);
    return { id: payment.id, paidAt: payment.paid_at, amount: payment.amount, status: payment.status, isTest: payment.is_test, clientName: clients.data?.find((client) => client.id === payment.client_id)?.name ?? '-', invoiceId: invoice?.id ?? null, invoiceNumber: invoice?.invoice_number ?? null };
  });
  const quotationOf = new Map((versions.data ?? []).map((version) => [version.id, version]));
  const real = new Set(rows.filter((payment) => payment.status === 'VALID' && !payment.is_test).map((payment) => payment.id));
  const received = links.filter((link) => real.has(link.payment_id)).flatMap((link) => {
    const version = bills.find((bill) => bill.id === link.invoice_id)?.quotation_version_id;
    const quotationId = version ? quotationOf.get(version)?.quotation_id : undefined;
    return quotationId ? [{ quotationId, amount: Number(link.amount) }] : [];
  });
  const open = bills.filter((bill) => !bill.is_practice && ['ISSUED', 'PARTIALLY_PAID', 'OVERDUE'].includes(bill.payment_status));
  return {
    success: true,
    data: {
      moves: moneyMoves(facts, book), entries: book, unpaid: open.reduce((sum, bill) => sum + Number(bill.balance), 0), unpaidCount: open.length,
      projects: projectMoney((projects.data ?? []).filter((project) => project.status !== 'CANCELLED').map((project) => {
        const version = project.quotation_version_id ? quotationOf.get(project.quotation_version_id) : undefined;
        return { id: project.id, name: project.name, clientName: project.client_name, quotationId: version?.quotation_id ?? null, agreed: version ? Number(version.total) : null };
      }), received, book),
    },
  };
}
