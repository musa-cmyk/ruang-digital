import { BRIEF_SERVICES, FILE_BYTES, safeFileName, type FilesBy, type OrderFormInput } from '@ruang-digital/business';
import { callDatabase } from './database';

export interface SavedForm { state: 'OPEN' | 'LOCKED' | 'CLOSED'; service: string | null; answers: Record<string, string>; files_by: FilesBy | null; sent_at: string | null; files: Array<{ path: string; size: number }> }
export type FormOutcome = 'NEW' | 'UPDATED' | 'SAME' | 'LOCKED' | 'CLOSED' | 'UNKNOWN';
const BUCKET = 'berkas-klien';

export const getOrderForm = (token: string) => callDatabase<SavedForm | null>('get_order_form', { p_token: token });
export const saveOrderForm = (token: string, form: OrderFormInput) => callDatabase<FormOutcome>('submit_order_form', { p_token: token, p_service: form.service, p_answers: form.answers, p_files_by: form.filesBy, p_terms: form.terms });
const place = (token: string) => callDatabase<Place | null>('get_order_upload', { p_token: token });
export const serviceName = (service: string) => BRIEF_SERVICES[service] ?? 'Belum pasti';

async function storage(method: string, path: string, body?: object): Promise<Response> {
  const url = process.env.SUPABASE_URL?.replace(/\/$/, '');
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error('database_not_configured');
  // Storage reads the key from the Authorization header, whichever kind it is.
  return fetch(`${url}/storage/v1/${path}`, { method, cache: 'no-store', signal: AbortSignal.timeout(9000), headers: { 'Content-Type': 'application/json', apikey: key, Authorization: `Bearer ${key}` }, body: body && JSON.stringify(body) });
}

/** A one-time address the browser sends the file to, so the file itself never passes through this small server. */
export const openUpload = (token: string, name: string, size: number) => openPlace(() => place(token), name, size);
export interface Place { folder: string; state: 'OPEN' | 'FULL' | 'LOCKED' | 'CLOSED' }
export async function openPlace(find: () => Promise<Place | null>, name: string, size: number): Promise<{ url: string; path: string; type: string } | { problem: string; status: number }> {
  const file = safeFileName(name);
  if (!file) return { status: 422, problem: 'Jenis berkas ini belum bisa diunggah. Kirim lewat WhatsApp saja.' };
  if (!(size > 0 && size <= FILE_BYTES)) return { status: 422, problem: 'Ukuran berkas paling besar 5 MB. Yang lebih besar kirim lewat WhatsApp.' };
  const target = await find();
  if (!target) return { status: 404, problem: 'Tautan formulirnya tidak dikenal.' };
  if (target.state === 'FULL') return { status: 409, problem: 'Tempat berkasnya sudah penuh. Kirim sisanya lewat WhatsApp.' };
  if (target.state !== 'OPEN') return { status: 409, problem: 'Formulir ini sudah kami bahas, jadi berkas baru dikirim lewat WhatsApp saja.' };
  const path = `${target.folder}/${crypto.randomUUID().slice(0, 8)}-${file.name}`;
  const response = await storage('POST', `object/upload/sign/${BUCKET}/${path}`, {});
  if (!response.ok) throw new Error(`storage_sign_${response.status}`);
  const { url } = (await response.json()) as { url: string };
  return { url: `${process.env.SUPABASE_URL!.replace(/\/$/, '')}/storage/v1${url}`, path, type: file.type };
}

export async function removeUpload(token: string, path: string): Promise<boolean> {
  const target = await place(token);
  if (!target || (target.state !== 'OPEN' && target.state !== 'FULL') || !path.startsWith(`${target.folder}/`) || path.includes('..')) return false;
  const response = await storage('DELETE', `object/${BUCKET}`, { prefixes: [path] });
  return response.ok;
}
