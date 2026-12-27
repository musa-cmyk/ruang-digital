/**
 * @file apps/owner/src/lib/records/service.ts
 * @description Owner access to the lists around a project. Row security and checks in the database decide what is allowed.
 */

import type { CrmError, CrmResult, RecordKind, WorkRecordRead, WorkRecordValues } from '@ruang-digital/types';
import { getAuthorizedWorkspace } from '../crm/auth';
import { jakartaDate } from '../finance/format';
import { createClient } from '../supabase/server';
import { finished, RECORD_KINDS } from './kinds';

function recordError(error: { message?: string; code?: string }): CrmError {
  const text = error.message ?? '';
  if (/work_records_dates/.test(text)) return { code: 'VALIDATION_ERROR', message: 'Tanggal akhir tidak boleh sebelum tanggal mulai.' };
  if (/link_check/.test(text)) return { code: 'VALIDATION_ERROR', message: 'Tautan harus diawali https:// dan tanpa spasi.' };
  if (error.code === '42501') return { code: 'UNAUTHORIZED', message: 'Sesi tidak punya akses. Silakan login kembali.' };
  if (error.code === '23514' || error.code === '22P02' || error.code === '22007' || error.code === '22008' || error.code === '23503') return { code: 'VALIDATION_ERROR', message: 'Ada isian yang belum benar. Periksa lagi, lalu simpan.' };
  return { code: 'DATABASE_ERROR', message: 'Data belum bisa diproses. Coba lagi sebentar.' };
}
const invalid = (message: string): CrmResult<never> => ({ success: false, error: { code: 'VALIDATION_ERROR', message } });

export interface Choice { id: string; name: string }
export interface RecordsPage { records: WorkRecordRead[]; clients: Choice[]; projects: Array<Choice & { clientName: string }>; products: Choice[] }

export async function loadRecords(kind: RecordKind): Promise<CrmResult<RecordsPage>> {
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return owner;
  const [records, clients, projects, products] = await Promise.all([
    supabase.from('work_records').select('*').eq('kind', kind).order('created_at', { ascending: false }),
    supabase.from('clients').select('id, name').eq('workspace_id', owner.data.workspaceId).order('name'),
    supabase.from('project_overview').select('*').order('created_at', { ascending: false }),
    supabase.from('work_records').select('*').eq('kind', 'PRODUCT').order('title'),
  ]);
  const failed = records.error ?? clients.error ?? projects.error ?? products.error;
  if (failed) return { success: false, error: recordError(failed) };
  return {
    success: true,
    data: {
      records: records.data ?? [], clients: clients.data ?? [],
      projects: (projects.data ?? []).map((project) => ({ id: project.id, name: project.name, clientName: project.client_name })),
      products: (products.data ?? []).map((product) => ({ id: product.id, name: product.title })),
    },
  };
}

/** Every open row, for the dashboard. */
export async function listOpenRecords(): Promise<CrmResult<WorkRecordRead[]>> {
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return owner;
  const { data, error } = await supabase.from('work_records').select('*').in('status', ['OPEN', 'DOING', 'WAITING', 'ACTIVE']);
  return error ? { success: false, error: recordError(error) } : { success: true, data: data ?? [] };
}

export async function saveRecord(kind: RecordKind, id: string | null, input: WorkRecordValues): Promise<CrmResult<null>> {
  const config = RECORD_KINDS[kind];
  if (!config) return invalid('Menu tidak dikenal.');
  const link = input.link?.trim() || null;
  if (link && !/^https:\/\/\S+$/.test(link)) return invalid('Tautan harus diawali https:// dan tanpa spasi.');
  const checklist = config.checklist ? input.checklist.map((item) => ({ text: String(item.text).trim().slice(0, 200), done: item.done === true })).filter((item) => item.text) : [];
  if (kind === 'HANDOVER' && input.status === 'DONE' && !checklist.every((item) => item.done)) return invalid('Centang semua daftar periksa dulu sebelum menandai selesai.');
  if (config.category && !(String(input.category) in config.category.options)) return invalid(`Pilih ${config.category.label.toLowerCase()} dulu.`);
  const values: WorkRecordValues = {
    title: input.title.trim(), status: input.status, note: input.note?.trim() || null, checklist, link: config.link ? link : null,
    category: config.category ? input.category : null, client_id: config.client ? input.client_id : null, project_id: config.project ? input.project_id : null, product_id: config.product ? input.product_id : null,
    amount: config.amount ? input.amount : null, end_date: config.end ? input.end_date : null, start_date: input.start_date,
  };
  const missing = { start: values.start_date, end: values.end_date, link: values.link, project: values.project_id };
  // A stopped schedule has no next date.
  const required = (config.required ?? []).filter((name) => !(kind === 'MAINTENANCE' && values.status === 'STOPPED' && name === 'end'));
  if (required.some((name) => !missing[name])) return invalid('Masih ada isian wajib yang kosong.');
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return owner;
  const { data, error } = id
    ? await supabase.from('work_records').update(values).eq('id', id).eq('kind', kind).select('id')
    : await supabase.from('work_records').insert({ ...values, workspace_id: owner.data.workspaceId, kind }).select('id');
  if (error) return { success: false, error: recordError(error) };
  return data?.length ? { success: true, data: null } : { success: false, error: { code: 'NOT_FOUND', message: 'Data tidak ditemukan.' } };
}

async function change(id: string, make: (record: WorkRecordRead) => Partial<WorkRecordValues> | string): Promise<CrmResult<null>> {
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return owner;
  const { data, error } = await supabase.from('work_records').select('*').eq('id', id).maybeSingle();
  if (error) return { success: false, error: recordError(error) };
  if (!data) return { success: false, error: { code: 'NOT_FOUND', message: 'Data tidak ditemukan.' } };
  const values = make(data);
  if (typeof values === 'string') return invalid(values);
  const saved = await supabase.from('work_records').update(values).eq('id', id);
  return saved.error ? { success: false, error: recordError(saved.error) } : { success: true, data: null };
}

export const finishRecord = (id: string) => change(id, (record) => (record.kind === 'HANDOVER' && !record.checklist.every((item) => item.done) ? 'Centang semua daftar periksa dulu sebelum menandai selesai.' : finished(record, jakartaDate())));
export const tickRecord = (id: string, index: number, done: boolean) => change(id, (record) => (record.checklist[index] ? { checklist: record.checklist.map((item, position) => (position === index ? { ...item, done } : item)) } : 'Data tidak ditemukan.'));

export async function deleteRecord(id: string): Promise<CrmResult<null>> {
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return owner;
  const { error } = await supabase.from('work_records').delete().eq('id', id);
  return error ? { success: false, error: recordError(error) } : { success: true, data: null };
}
