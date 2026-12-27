/**
 * @file apps/owner/src/lib/testimonials/service.ts
 * @description What clients say. The database locks a client's own words and refuses to publish without permission.
 */

import { readTestimonial, type TestimonialInput } from '@ruang-digital/business';
import type { CrmError, CrmResult, TestimonialRead } from '@ruang-digital/types';
import { getAuthorizedWorkspace } from '../crm/auth';
import { createClient } from '../supabase/server';

function testimonialError(error: { message?: string; code?: string }): CrmError {
  const text = error.message ?? '';
  if (/ready_to_publish/.test(text)) return { code: 'CONFLICT', message: 'Testimoni butuh kalimat, nama, dan izin orangnya sebelum bisa tampil di situs.' };
  if (/client_words_locked/.test(text)) return { code: 'CONFLICT', message: 'Kalimat yang dikirim klien sendiri tidak bisa diubah.' };
  if (error.code === '42501') return { code: 'UNAUTHORIZED', message: 'Sesi tidak punya akses. Silakan login kembali.' };
  if (error.code === '23514') return { code: 'VALIDATION_ERROR', message: 'Ada isian yang belum benar. Periksa nama dan kalimatnya.' };
  return { code: 'DATABASE_ERROR', message: 'Data belum bisa diproses. Coba lagi sebentar.' };
}

export async function listTestimonials(): Promise<CrmResult<TestimonialRead[]>> {
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return owner;
  const { data, error } = await supabase.from('testimonials').select('*').eq('workspace_id', owner.data.workspaceId).order('created_at', { ascending: false });
  return error ? { success: false, error: testimonialError(error) } : { success: true, data: data ?? [] };
}

/** An empty testimonial with a secret link for the client to fill in. */
export async function requestTestimonial(name: string, projectId: string | null, workId: string | null): Promise<CrmResult<null>> {
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return owner;
  const recipient = name.replace(/\s+/g, ' ').trim();
  if (!recipient || recipient.length > 100) return { success: false, error: { code: 'VALIDATION_ERROR', message: 'Tulis nama orang yang kamu mintai testimoni.' } };
  const { error } = await supabase.from('testimonials').insert({ workspace_id: owner.data.workspaceId, recipient_name: recipient, project_id: projectId, portfolio_item_id: workId });
  if (error && /project_id_key/.test(error.message)) return { success: false, error: { code: 'CONFLICT', message: 'Testimoni untuk proyek ini sudah pernah diminta. Tautannya ada di daftar.' } };
  return error ? { success: false, error: testimonialError(error) } : { success: true, data: null };
}

export async function saveTestimonial(id: string | null, input: TestimonialInput, allowed: boolean, workId: string | null): Promise<CrmResult<null>> {
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return owner;
  const { value, problem } = readTestimonial(input);
  // A client's own words are never judged again: only the character and the work can change, and the database checks that.
  if (problem && !id) return { success: false, error: { code: 'VALIDATION_ERROR', message: problem } };
  const row = { author_name: value.name, author_role: value.role || null, quote: value.quote, avatar: value.avatar, allowed, portfolio_item_id: workId };
  const { error } = id
    ? await supabase.from('testimonials').update(row).eq('id', id)
    : await supabase.from('testimonials').insert({ ...row, workspace_id: owner.data.workspaceId, recipient_name: value.name });
  return error ? { success: false, error: testimonialError(error) } : { success: true, data: null };
}

export async function publishTestimonial(id: string, published: boolean): Promise<CrmResult<null>> {
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return owner;
  const { error } = await supabase.from('testimonials').update({ is_published: published }).eq('id', id);
  return error ? { success: false, error: testimonialError(error) } : { success: true, data: null };
}

export async function deleteTestimonial(id: string): Promise<CrmResult<null>> {
  const supabase = await createClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return owner;
  const { error } = await supabase.from('testimonials').delete().eq('id', id);
  return error ? { success: false, error: testimonialError(error) } : { success: true, data: null };
}
