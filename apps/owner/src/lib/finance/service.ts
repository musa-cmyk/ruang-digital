/**
 * @file apps/owner/src/lib/finance/service.ts
 * @description Owner access to invoices and payments. All writes are checked database functions.
 */

import type { CrmError, CrmResult, InvoiceItemInput, InvoiceItemRead, InvoiceOverview, PaymentAllocationRead, PaymentRead } from '@ruang-digital/types';
import { createClient } from '../supabase/server';
import { getAuthorizedWorkspace } from '../crm/auth';

const MESSAGES: Array<[RegExp, string]> = [
  [/exceeds the quotation/i, 'Totalnya melebihi nilai penawaran. Kurangi persentase atau batalkan invoice lain untuk penawaran ini.'],
  [/fully billed/i, 'Seluruh nilai penawaran ini sudah dibuatkan invoice.'],
  [/must be issued before billing/i, 'Terbitkan penawarannya dulu sebelum membuat invoice.'],
  [/needs a client/i, 'Penawaran ini masih untuk lead. Buat penawaran untuk klien supaya bisa ditagih.'],
  [/active client not found/i, 'Pilih klien yang masih aktif.'],
  [/between 1 and 100 items/i, 'Isi minimal satu pekerjaan.'],
  [/due date/i, 'Isi tanggal jatuh tempo dulu.'],
  [/invoice total must be/i, 'Total invoice harus lebih dari nol dan tanpa sen.'],
  [/exceeds the invoice balance/i, 'Jumlahnya melebihi sisa tagihan.'],
  [/payment must be a whole/i, 'Jumlah pembayaran harus lebih dari nol dan tanpa sen.'],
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
export interface InvoiceDetail { invoice: InvoiceOverview; items: InvoiceItemRead[]; payments: InvoicePayment[] }

export async function getInvoice(id: string): Promise<CrmResult<InvoiceDetail>> {
  const { supabase, owner } = await ownerClient();
  if (!owner.success) return owner;
  const [invoice, items, allocations] = await Promise.all([
    supabase.from('invoice_overview').select('*').eq('id', id).eq('workspace_id', owner.data.workspaceId).maybeSingle(),
    supabase.from('invoice_items').select('*').eq('invoice_id', id).order('sort_order'),
    supabase.from('payment_allocations').select('*').eq('invoice_id', id),
  ]);
  const failed = invoice.error ?? items.error ?? allocations.error;
  if (failed) return { success: false, error: financeError(failed) };
  if (!invoice.data) return { success: false, error: { code: 'NOT_FOUND', message: 'Invoice tidak ditemukan.' } };
  const links = (allocations.data ?? []) as PaymentAllocationRead[];
  let payments: InvoicePayment[] = [];
  if (links.length) {
    const result = await supabase.from('payments').select('*').in('id', links.map((link) => link.payment_id)).order('paid_at', { ascending: false });
    if (result.error) return { success: false, error: financeError(result.error) };
    payments = ((result.data ?? []) as PaymentRead[]).map((payment) => ({ ...payment, allocated: links.find((link) => link.payment_id === payment.id)!.amount }));
  }
  return { success: true, data: { invoice: invoice.data, items: items.data ?? [], payments } };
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
export const reversePayment = (id: string, reason: string) => run<undefined>((db) => db.rpc('reverse_payment', { p_payment_id: id, p_reason: reason }));

export interface RecordPaymentInput { requestId: string; invoiceId: string; amount: number; method: string; paidOn: string; reference: string | null }

export const recordPayment = (input: RecordPaymentInput) => run<string>((db) => db.rpc('record_invoice_payment', {
  p_request_id: input.requestId, p_invoice_id: input.invoiceId, p_amount: input.amount, p_method: input.method, p_paid_on: input.paidOn, p_reference: input.reference,
}));
