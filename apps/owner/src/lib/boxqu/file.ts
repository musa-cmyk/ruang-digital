import { createClient } from '@/lib/supabase/client';

/** Files go straight from this browser to the closed bucket. */
export async function uploadBoxFile(file: File, extension: string): Promise<string> {
  const path = `${crypto.randomUUID()}.${extension}`;
  const { error } = await createClient().storage.from('boxqu').upload(path, file, { contentType: file.type || 'application/octet-stream' });
  if (error) throw error;
  return path;
}
/** Best effort: a leftover file is harmless. */
export async function removeBoxFile(path: string): Promise<void> { await createClient().storage.from('boxqu').remove([path]).catch(() => undefined); }
