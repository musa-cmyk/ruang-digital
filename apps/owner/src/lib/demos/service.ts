/**
 * @file apps/owner/src/lib/demos/service.ts
 * @description Free demos made on the site, and the ones asked for by hand.
 */

import { canDemo, shownFileName, tidyName } from '@ruang-digital/business';
import type { CrmResult, DemoRead } from '@ruang-digital/types';
import { getAuthorizedWorkspace } from '../crm/auth';
import { createClient } from '../supabase/server';

const FILES = 'berkas-klien';
const FIELDS = 'id, number, token, kind, status, model, business, town, headline, phone, email, story, refs, may_show, shown_as, choice, chosen_at, handled_at, visits, created_at, ready_at, expires_at';
export type Demo = Omit<DemoRead, 'workspace_id' | 'page'>;
export interface DemoFile { name: string; link: string | null }
const failed = (message: string) => ({ success: false, error: { code: 'DATABASE_ERROR', message } }) as const;
const AGAIN = 'Belum tersimpan. Coba lagi sebentar.', GONE = 'Demo ini sudah tidak ada. Muat ulang halaman.';

async function open() {
  const supabase = await createClient();
  return { supabase, owner: await getAuthorizedWorkspace(supabase) };
}

export async function listDemos(): Promise<CrmResult<Demo[]>> {
  const { supabase, owner } = await open();
  if (!owner.success) return owner;
  const { data, error } = await supabase.from('demos').select(FIELDS).eq('workspace_id', owner.data.workspaceId).order('created_at', { ascending: false }).limit(500);
  return error ? failed('Daftar demo belum bisa dimuat. Coba lagi sebentar.') : { success: true, data };
}
/** Asked for by hand and not made yet, or liked and not contacted yet. */
export async function listWaitingDemos(): Promise<CrmResult<Demo[]>> {
  const result = await listDemos();
  return result.success ? { success: true, data: result.data.filter((demo) => demo.status === 'WAITING' || (demo.choice && !demo.handled_at && demo.status === 'READY')) } : result;
}

/** Pictures sent along with a request. The links open for one hour. */
export async function demoFiles(ids: string[]): Promise<Record<string, DemoFile[]>> {
  if (ids.length === 0) return {};
  const { supabase, owner } = await open();
  if (!owner.success) return {};
  const bucket = supabase.storage.from(FILES);
  return Object.fromEntries(await Promise.all(ids.slice(0, 30).map(async (id) => {
    const { data } = await bucket.list(id, { limit: 10 });
    return [id, await Promise.all((data ?? []).map(async (file) => { const name = shownFileName(`${id}/${file.name}`); return { name, link: (await bucket.createSignedUrl(`${id}/${file.name}`, 3600, { download: name })).data?.signedUrl ?? null }; }))] as const;
  })));
}

export async function setDemo(id: string, action: 'EXTEND' | 'CLOSE' | 'HANDLED'): Promise<CrmResult<null>> {
  const { supabase, owner } = await open();
  if (!owner.success) return owner;
  const { data, error } = await supabase.rpc('set_demo', { p_id: id, p_action: action });
  return error ? failed(AGAIN) : data === 'OK' ? { success: true, data: null } : failed(data === 'EMPTY' ? 'Demonya belum dibuat. Pilih modelnya atau unggah halamannya dulu.' : GONE);
}

export async function finishDemo(id: string, model: string, page: string): Promise<CrmResult<null>> {
  if (model && !canDemo(model)) return failed('Model itu belum bisa dipakai untuk demo.');
  if (page && (!/<html[\s>]/i.test(page) || !/<head[\s>]/i.test(page) || page.length > 1_500_000)) return failed('Berkasnya harus halaman HTML yang utuh, paling besar 1,5 MB.');
  const { supabase, owner } = await open();
  if (!owner.success) return owner;
  const { data, error } = await supabase.rpc('finish_demo', { p_id: id, p_model: model || null, p_page: page || null });
  return error ? failed(AGAIN) : data === 'OK' ? { success: true, data: null } : failed(data === 'EMPTY' ? 'Pilih modelnya atau unggah halamannya dulu.' : GONE);
}

/** Null takes it off the site. */
export async function showDemo(id: string, name: string | null): Promise<CrmResult<null>> {
  const shown = name === null ? null : tidyName(name);
  if (name !== null && !shown) return failed('Tulis nama 2 sampai 28 huruf, tanpa alamat situs.');
  const { supabase, owner } = await open();
  if (!owner.success) return owner;
  const { data, error } = await supabase.rpc('show_demo', { p_id: id, p_name: shown });
  return error ? failed(AGAIN) : data === 'OK' ? { success: true, data: null } : failed(data === 'NO_PERMISSION' ? 'Orangnya tidak mengizinkan nama usahanya dipajang. Pakai nama lain.' : GONE);
}

export async function deleteDemo(id: string): Promise<CrmResult<null>> {
  const { supabase, owner } = await open();
  if (!owner.success) return owner;
  const { data, error } = await supabase.rpc('delete_demo', { p_id: id });
  if (error || data !== 'OK') return failed(error ? AGAIN : GONE);
  try { const { data: files } = await supabase.storage.from(FILES).list(id, { limit: 100 }); if (files?.length) await supabase.storage.from(FILES).remove(files.map((file) => `${id}/${file.name}`)); } catch { /* the record is gone already */ }
  return { success: true, data: null };
}
