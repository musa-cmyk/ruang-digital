/**
 * @file apps/owner/src/lib/mails/service.ts
 * @description Emails to clients. The database decides what is due, the site sends it: only the site's server can read the Gmail app password.
 */

import { MAIL_PROBLEM, readEmail, type AgreedSheet, type MailProblem } from '@ruang-digital/business';
import type { ClientMailKind, ClientMailRead, CrmResult, ProjectReceiptRead } from '@ruang-digital/types';
import { getAuthorizedWorkspace } from '../crm/auth';
import { WEBSITE_URL } from '../finance/format';
import { createClient } from '../supabase/server';

export type MailState = Pick<ClientMailRead, 'id' | 'kind' | 'ref_id' | 'to_email' | 'status' | 'problem' | 'sent_at' | 'created_at'>;
const FIELDS = 'id, kind, ref_id, to_email, status, problem, sent_at, created_at';
const failed = (message: string) => ({ success: false, error: { code: 'DATABASE_ERROR', message } }) as const;
const AGAIN = 'Belum tersimpan. Coba lagi sebentar.';

async function open() {
  const supabase = await createClient();
  return { supabase, owner: await getAuthorizedWorkspace(supabase) };
}

/** The address that sends, or null while the emails are off. */
export async function mailAccount(): Promise<CrmResult<string | null>> {
  const { supabase, owner } = await open();
  if (!owner.success) return owner;
  const { data, error } = await supabase.rpc('get_mail_account');
  return error ? failed('Pengaturan email belum bisa dimuat.') : { success: true, data };
}

export async function saveMailAccount(address: string, secret: string): Promise<CrmResult<null>> {
  const email = readEmail(address), letters = String(secret).replace(/\s/g, '').toLowerCase();
  if (!email) return failed('Periksa lagi alamat Gmail-nya.');
  if (!/^[a-z]{16}$/.test(letters)) return failed('Sandi aplikasi berisi 16 huruf. Ini bukan sandi untuk masuk Gmail.');
  const { supabase, owner } = await open();
  if (!owner.success) return owner;
  const { error } = await supabase.rpc('save_mail_account', { p_address: email, p_secret: letters });
  return error ? failed(AGAIN) : { success: true, data: null };
}

export async function removeMailAccount(): Promise<CrmResult<null>> {
  const { supabase, owner } = await open();
  if (!owner.success) return owner;
  const { error } = await supabase.rpc('remove_mail_account');
  return error ? failed(AGAIN) : { success: true, data: null };
}

/** The site takes the email from the database by its number and sends it. */
async function knock(id: string): Promise<'SENT' | 'NOTHING' | MailProblem> {
  try {
    const response = await fetch(`${WEBSITE_URL}/api/surat`, { method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(25_000), headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
    return ((await response.json()) as { result: 'SENT' | 'NOTHING' | MailProblem }).result;
  } catch { return 'CONNECTION'; }
}

/** After money, an invoice or a project was written down: makes the receipts that are due and gives the numbers of the emails that wait. Never makes the work before it fail. */
export async function dueMails(): Promise<string[]> {
  try { const supabase = await createClient(); return (await supabase.rpc('due_client_mails')).data ?? []; } catch { return []; }
}
/** One after another, so Gmail sees one visitor. */
export async function sendDue(ids: string[]): Promise<void> { for (const id of ids) await knock(id); }

/** The owner presses the button and waits for the answer. */
export async function sendNow(kind: ClientMailKind, ref: string | null): Promise<CrmResult<null>> {
  const { supabase, owner } = await open();
  if (!owner.success) return owner;
  const { data, error } = await supabase.rpc('line_up_client_mail', { p_kind: kind, p_ref: ref });
  if (error || !data) return failed('Emailnya belum bisa disiapkan. Coba lagi sebentar.');
  if (data.status === 'NO_ACCOUNT') return failed('Emailnya belum menyala. Isi dulu di Pengaturan, bagian Email ke klien.');
  if (data.status === 'NO_ADDRESS' || !data.id) return failed('Klien ini belum punya alamat email, atau emailnya belum waktunya dikirim.');
  const result = await knock(data.id);
  return result === 'SENT' ? { success: true, data: null } : failed(result === 'NOTHING' ? 'Emailnya sedang dikirim. Muat ulang halaman sebentar lagi.' : MAIL_PROBLEM[result]);
}

export async function mailsFor(refs: string[]): Promise<MailState[]> {
  if (refs.length === 0) return [];
  const { supabase, owner } = await open();
  if (!owner.success) return [];
  const { data } = await supabase.from('client_mails').select(FIELDS).eq('workspace_id', owner.data.workspaceId).in('ref_id', refs).order('created_at');
  return data ?? [];
}

/** Emails that did not arrive, from the last month. One that still waits after ten minutes was never picked up. */
export async function listStuckMails(): Promise<CrmResult<MailState[]>> {
  const { supabase, owner } = await open();
  if (!owner.success) return owner;
  const { data, error } = await supabase.from('client_mails').select(FIELDS).eq('workspace_id', owner.data.workspaceId).neq('status', 'SENT').neq('kind', 'TEST').gte('created_at', new Date(Date.now() - 30 * 86_400_000).toISOString()).order('created_at').limit(50);
  return error ? failed('Daftar email belum bisa dimuat.') : { success: true, data: data.filter((mail) => mail.status === 'FAILED' || Date.now() - Date.parse(mail.created_at) > 600_000) };
}

export type Receipt = Omit<ProjectReceiptRead, 'workspace_id' | 'sheet'> & { sheet: AgreedSheet };
export async function projectReceipt(projectId: string): Promise<Receipt | null> {
  const { supabase, owner } = await open();
  if (!owner.success) return null;
  const { data } = await supabase.from('project_receipts').select('id, project_id, receipt_number, is_practice, sheet, issued_at').eq('workspace_id', owner.data.workspaceId).eq('project_id', projectId).maybeSingle();
  return data ? { ...data, sheet: data.sheet as AgreedSheet } : null;
}
/** The whole price and every payment, only for the last invoice of a project. */
export async function invoiceSheet(invoiceId: string): Promise<AgreedSheet | null> {
  const { supabase, owner } = await open();
  if (!owner.success) return null;
  return ((await supabase.rpc('get_invoice_sheet', { p_invoice_id: invoiceId })).data as AgreedSheet | null) ?? null;
}
