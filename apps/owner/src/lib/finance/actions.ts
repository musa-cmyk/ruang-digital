'use server';

import { revalidatePath } from 'next/cache';
import type { CashDirection, CrmResult } from '@ruang-digital/types';
import { withMails } from '../mails/after';
import * as service from './service';

async function refreshed<T>(work: Promise<CrmResult<T>>): Promise<CrmResult<T>> {
  const result = await work;
  if (result.success) { revalidatePath('/finance', 'layout'); revalidatePath('/projects', 'layout'); }
  return result;
}

export async function saveInvoiceDraftAction(input: service.SaveInvoiceInput) { return refreshed(service.saveInvoiceDraft(input)); }
export async function createInvoiceFromQuotationAction(versionId: string, percent: number | null, dueDate: string | null) { return refreshed(service.createInvoiceFromQuotation(versionId, percent, dueDate)); }
export async function issueInvoiceAction(id: string) { return refreshed(withMails(service.issueInvoice(id))); }
export async function voidInvoiceAction(id: string, reason: string) { return refreshed(service.voidInvoice(id, reason)); }
export async function recordPaymentAction(input: service.RecordPaymentInput) { return refreshed(withMails(service.recordPayment(input))); }
export async function reversePaymentAction(id: string, reason: string) { return refreshed(service.reversePayment(id, reason)); }
export async function deleteInvoiceAction(id: string) { return refreshed(service.deleteInvoice(id)); }
export async function markInvoicePracticeAction(id: string, practice: boolean) { return refreshed(withMails(service.markInvoicePractice(id, practice))); }
export async function issueCreditNoteAction(invoiceId: string, amount: number, reason: string) { return refreshed(service.issueCreditNote(invoiceId, amount, reason)); }
export async function saveCashEntryAction(id: string | null, direction: CashDirection, input: service.CashEntryInput) { return refreshed(service.saveCashEntry(id, direction, input)); }
export async function deleteCashEntryAction(id: string) { return refreshed(service.deleteCashEntry(id)); }
