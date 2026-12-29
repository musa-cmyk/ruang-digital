/**
 * @file apps/owner/src/lib/boxqu/service.ts
 * @description BoxQu, the store room of the website: its contents and the keys of buyers.
 */

import { BOX_CODE, BOX_FILE_BYTES, BOX_KINDS, TEMPLATE_CODES } from '@ruang-digital/business';
import type { BoxItemRead, BoxKeyRead, CrmResult } from '@ruang-digital/types';
import { getAuthorizedWorkspace } from '../crm/auth';
import { createClient } from '../supabase/server';

export type BoxItem = Omit<BoxItemRead, 'workspace_id'>;
export type BoxKey = Omit<BoxKeyRead, 'workspace_id'>;
export interface BoxItemInput { code: string; kind: string; title: string; summary: string | null; picture_path: string | null; link: string | null; price: number | null }
export interface BoxFileInput { code: string; kind: string; title: string; path: string; name: string; size: number }

const failed = (message: string) => ({ success: false, error: { code: 'DATABASE_ERROR', message } }) as const;
const invalid = (message: string) => ({ success: false, error: { code: 'VALIDATION_ERROR', message } }) as const;
const AGAIN = 'Belum tersimpan. Coba lagi sebentar.';
const FILE = /^[0-9a-f-]{36}\.[a-z0-9]{1,8}$/, PICTURE = /^[0-9a-f-]{36}\.(webp|jpg|png)$/;
const readKind = (value: unknown) => BOX_KINDS.find((kind) => kind.id === value)?.id;
const clean = (value: unknown, limit: number) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, limit) : '');

async function open() {
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  return { supabase, owner };
}

export async function getBox(): Promise<CrmResult<{ items: BoxItem[]; keys: BoxKey[] }>> {
  const { supabase, owner } = await open();
  if (!owner.success) return owner;
  const [items, keys] = await Promise.all([
    supabase.from('box_items').select('id, code, kind, title, summary, picture_path, link, price, file_path, file_name, file_size, is_published, created_at, updated_at').eq('workspace_id', owner.data.workspaceId).order('created_at', { ascending: false }).limit(1000),
    supabase.from('box_keys').select('id, number, token, holder, codes, all_templates, is_closed, downloads, created_at, last_used_at').eq('workspace_id', owner.data.workspaceId).order('number', { ascending: false }).limit(1000),
  ]);
  if (items.error || keys.error) return failed('BoxQu belum bisa dimuat. Coba lagi sebentar.');
  return { success: true, data: { items: items.data, keys: keys.data } };
}

/** Puts an uploaded file with the item of its code, or makes that item. Gives back the file it replaced. */
// The site lists its own templates, so a template row never shows as a card of its own.
export async function putFile(input: BoxFileInput): Promise<CrmResult<{ replaced: string | null }>> {
  const kind = readKind(input.kind), title = clean(input.title, 80), name = clean(input.name, 120);
  if (!kind || !BOX_CODE.test(input.code) || title.length < 2 || name.length < 3 || !FILE.test(input.path)) return invalid('Nama berkasnya tidak terbaca. Contoh yang benar: W-5 Rumah Makan.zip');
  if (!Number.isInteger(input.size) || input.size <= 0 || input.size > BOX_FILE_BYTES) return invalid('Berkasnya kosong atau lebih dari 50 MB.');
  const { supabase, owner } = await open();
  if (!owner.success) return owner;
  const file = { file_path: input.path, file_name: name, file_size: input.size };
  const { data: known, error } = await supabase.from('box_items').select('id, file_path').eq('workspace_id', owner.data.workspaceId).eq('code', input.code).maybeSingle();
  if (error) return failed(AGAIN);
  const saved = known ? await supabase.from('box_items').update({ ...file, ...(TEMPLATE_CODES.includes(input.code) ? { kind, title, price: null, is_published: false } : {}), updated_at: new Date().toISOString() }).eq('id', known.id) : await supabase.from('box_items').insert({ workspace_id: owner.data.workspaceId, code: input.code, kind, title, ...file });
  return saved.error ? failed(AGAIN) : { success: true, data: { replaced: known?.file_path ?? null } };
}

export async function saveItem(id: string | null, input: BoxItemInput): Promise<CrmResult<null>> {
  const kind = readKind(input.kind), title = clean(input.title, 80), code = clean(input.code, 12).toUpperCase(), link = clean(input.link, 400) || null;
  if (!kind) return invalid('Pilih jenisnya.');
  if (!BOX_CODE.test(code)) return invalid('Kodenya huruf, tanda hubung, lalu angka, misalnya J-3.');
  if (title.length < 2) return invalid('Isi namanya.');
  if (link && !/^(https:\/\/|\/)[^\s]+$/.test(link)) return invalid('Tautannya harus diawali https://');
  if (input.price !== null && (!Number.isInteger(input.price) || input.price < 1000 || input.price > 100_000_000)) return invalid('Harganya paling sedikit Rp1.000. Kosongkan kalau gratis.');
  if (input.picture_path && !PICTURE.test(input.picture_path)) return invalid('Gambarnya tidak terbaca. Pilih lagi.');
  const { supabase, owner } = await open();
  if (!owner.success) return owner;
  const row = { code, kind, title, summary: clean(input.summary, 160) || null, picture_path: input.picture_path, link, price: input.price };
  const { error } = id ? await supabase.from('box_items').update({ ...row, updated_at: new Date().toISOString() }).eq('id', id) : await supabase.from('box_items').insert({ workspace_id: owner.data.workspaceId, ...row });
  return error ? failed(error.code === '23505' ? 'Kode itu sudah dipakai. Pilih kode lain.' : AGAIN) : { success: true, data: null };
}

export async function publishItem(id: string, shown: boolean): Promise<CrmResult<null>> {
  const { supabase, owner } = await open();
  if (!owner.success) return owner;
  const { error } = await supabase.from('box_items').update({ is_published: shown, updated_at: new Date().toISOString() }).eq('id', id);
  return error ? failed(AGAIN) : { success: true, data: null };
}

export async function deleteItem(id: string): Promise<CrmResult<null>> {
  const { supabase, owner } = await open();
  if (!owner.success) return owner;
  const { error } = await supabase.from('box_items').delete().eq('id', id);
  return error ? failed('Belum terhapus. Coba lagi sebentar.') : { success: true, data: null };
}

export async function createKey(holder: string, codes: string[], allTemplates: boolean, price: number): Promise<CrmResult<{ token: string }>> {
  const name = clean(holder, 80), wanted = Array.isArray(codes) ? codes.filter((code) => BOX_CODE.test(code)).slice(0, 500) : [];
  if (name.length < 2) return invalid('Isi nama pembelinya.');
  if (!wanted.length && !allTemplates) return invalid('Pilih apa saja yang dibeli.');
  if (!Number.isFinite(price) || price < 0 || price > 100_000_000) return invalid('Jumlah uangnya tidak terbaca.');
  const { supabase, owner } = await open();
  if (!owner.success) return owner;
  const { data, error } = await supabase.rpc('create_box_key', { p_holder: name, p_codes: wanted, p_all_templates: allTemplates, p_price: Math.trunc(price) });
  return error || !data ? failed('Kuncinya belum jadi. Coba lagi sebentar.') : { success: true, data: { token: data } };
}

export async function closeKey(id: string, closed: boolean): Promise<CrmResult<null>> {
  const { supabase, owner } = await open();
  if (!owner.success) return owner;
  const { error } = await supabase.from('box_keys').update({ is_closed: closed }).eq('id', id);
  return error ? failed(AGAIN) : { success: true, data: null };
}
